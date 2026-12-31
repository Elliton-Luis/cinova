import { existsSync, mkdirSync, renameSync, rmSync, statSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../../ambiente/processos.ts';
import { exigirOriginal, lerLive } from '../../live/ler_live.ts';
import { repetirSeOcupado } from '../../midia/trava_de_arquivo.ts';
import { medirDuracaoAudio } from '../../render/medicoes_de_midia.ts';
import { FalhaDeExtracao } from './falha_de_extracao.ts';
import { lerOrigem, SO_ARQUIVOS_LOCAIS, type OrigemLida } from './ler_origem.ts';

const AMOSTRAS_POR_SEGUNDO = 16_000;
const TAXA_DE_BITS = '32k';
const FOLGA_DO_FIM_S = 0.05;
const BYTES_POR_MB = 1024 * 1024;
// Abaixo de 1, porque o Opus pode passar um pouco do pico que recebe.
const PICO_DA_MISTURA = 0.95;
// `level=false` tira o ganho automático; `latency` tira o atraso do limitador.
const MISTURA_SEM_ESTOURO = `normalize=0,alimiter=limit=${PICO_DA_MISTURA}:level=false:latency=true`;
// O padrão do FFmpeg, 0,1 s, deixa passar buracos menores sem o silêncio.
const MENOR_BURACO_S = 0.01;

type AoProgredir = (porcento: number) => void;

export type PedidoDeSom = { live: string; de_s?: number; ate_s?: number };

export type SomExtraido = {
  id: string;
  audio: string;
  duracao_s: number;
  tamanho_mb: number;
  inicio_s: number;
  tem_video: boolean;
  repetido: boolean;
  varias_faixas: boolean;
};

type Corte = { de_ms: number; ate_ms: number; nome: string };

const emMs = (segundos: number): number => Math.round(segundos * 1000);
const tresCasas = (valor: number): number => Math.round(valor * 1000) / 1000;

function definirCorte({ de_s, ate_s }: PedidoDeSom, duracao: number): Corte {
  const recusar = (motivo: string) => new FalhaDeExtracao('trecho_invalido', motivo);
  const de = emMs(de_s ?? 0);
  const total = emMs(duracao);
  if (ate_s !== undefined && emMs(ate_s) <= de) throw recusar('`ate_s` precisa ser maior que `de_s`.');
  if (de >= total) throw recusar(`\`de_s\` precisa ser menor que a duração, ${tresCasas(duracao)} s.`);
  if (ate_s !== undefined && ate_s > duracao + FOLGA_DO_FIM_S) {
    throw recusar(`\`ate_s\` passa da duração, ${tresCasas(duracao)} s.`);
  }
  const ate = ate_s === undefined ? total : Math.min(emMs(ate_s), total);
  const temTrecho = de_s !== undefined || ate_s !== undefined;
  return { de_ms: de, ate_ms: ate, nome: temTrecho ? `som_${de}_${ate}.ogg` : 'som.ogg' };
}

// Cada faixa começa no instante 0 do original; o silêncio completa o começo, os buracos e o fim.
export function montarFiltroDoSom(
  { faixas_de_audio: faixas, instante_zero_s }: OrigemLida,
  { de_ms, ate_ms }: Pick<Corte, 'de_ms' | 'ate_ms'>,
  amostras_por_segundo: number,
): string {
  const indices = Array.from({ length: faixas }, (_, i) => i);
  const preparos = indices.map(
    (i) => `[0:a:${i}]asetpts=PTS-(${instante_zero_s})/TB,aresample=${amostras_por_segundo}:async=1:min_hard_comp=${MENOR_BURACO_S}:first_pts=0,aformat=channel_layouts=mono[a${i}]`,
  );
  const entradas = indices.map((i) => `[a${i}]`).join('');
  const mistura = faixas > 1 ? `amix=inputs=${faixas}:${MISTURA_SEM_ESTOURO},` : '';
  const fim = ate_ms / 1000;
  const corte = `apad=whole_dur=${fim},atrim=start=${de_ms / 1000}:end=${fim},asetpts=PTS-STARTPTS`;
  return [...preparos, `${entradas}${mistura}${corte}[som]`].join(';');
}

// Lê as linhas de `-progress`; uma linha partida entre dois pedaços espera o resto.
function lerProgresso(total_ms: number, aoProgredir: AoProgredir): (parte: Buffer) => void {
  let resto = '';
  return (parte) => {
    const linhas = (resto + parte.toString('utf-8')).split('\n');
    resto = linhas.pop()!;
    for (const linha of linhas) {
      const microssegundos = /^out_time_us=(\d+)/.exec(linha)?.[1];
      if (microssegundos) aoProgredir(Number(microssegundos) / 10 / total_ms);
    }
  };
}

async function gravarSom(arquivo: string, destino: string, filtro: string, aoReceberSaida: (parte: Buffer) => void): Promise<void> {
  const parcial = `${destino}.${process.pid}.tmp`;
  try {
    const r = await executarProcesso('ffmpeg', [
      '-v', 'error', '-nostdin', '-y', '-nostats', '-progress', 'pipe:1',
      // O FFmpeg ignora o vídeo descartado ao zerar o tempo de um MPEG-TS: o filtro zera pelo arquivo todo.
      '-copyts', ...SO_ARQUIVOS_LOCAIS, '-i', arquivo,
      '-filter_complex', filtro, '-map', '[som]', '-vn',
      // Título, autor e capítulos do original não saem do PC junto com o som.
      '-map_metadata', '-1', '-map_chapters', '-1',
      '-ac', '1', '-ar', String(AMOSTRAS_POR_SEGUNDO), '-c:a', 'libopus', '-b:a', TAXA_DE_BITS,
      // Sem isto, o Ogg leva um número sorteado e os bytes mudam a cada extração.
      '-fflags', '+bitexact', '-flags:a', '+bitexact', '-f', 'ogg', parcial,
    ], { aoReceberSaida });
    if (r.codigo !== 0) throw new FalhaDeExtracao('arquivo_invalido', 'O FFmpeg não conseguiu ler o áudio.');
    repetirSeOcupado(() => renameSync(parcial, destino));
  } finally {
    rmSync(parcial, { force: true });
  }
}

export async function extrairSom(pedido: PedidoDeSom, aoProgredir: AoProgredir = () => {}): Promise<SomExtraido> {
  const live = lerLive(pedido.live);
  const original = exigirOriginal(live);
  const lida = await lerOrigem(original);
  const { origem, faixas_de_audio } = lida;
  // A duração é a do `live.json`: outro FFmpeg mediria 1 ms a mais e mudaria o nome do trecho e a chave.
  const corte = definirCorte(pedido, live.ficha.duracao_s);
  const pasta = path.join(live.pasta, 'som');
  mkdirSync(pasta, { recursive: true });

  const audio = path.join(pasta, corte.nome);
  const repetido = existsSync(audio);
  if (!repetido) {
    const filtro = montarFiltroDoSom(lida, corte, AMOSTRAS_POR_SEGUNDO);
    await gravarSom(original, audio, filtro, lerProgresso(corte.ate_ms - corte.de_ms, aoProgredir));
  }
  return {
    id: live.ficha.id,
    audio,
    duracao_s: tresCasas(await medirDuracaoAudio(audio)),
    tamanho_mb: tresCasas(statSync(audio).size / BYTES_POR_MB),
    inicio_s: corte.de_ms / 1000,
    tem_video: origem.largura !== null,
    repetido,
    varias_faixas: faixas_de_audio > 1,
  };
}
