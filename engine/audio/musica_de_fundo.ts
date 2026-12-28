// Música de fundo dos perfis com o bloco `mixagem`: faixa contínua e volume medido.
import { rmSync } from 'node:fs';
import type { FalaTimeline, MixagemPerfil } from '../contratos.ts';
import { lerResumoEbur128, medirDuracaoAudio } from '../render/medicoes_de_midia.ts';
import { medirLufsNaFala } from './medida_na_fala.ts';
import { criarGrafo, gravarNo, PREPARO_DO_AUDIO, rodarFfmpeg, type GrafoDeAudio } from './grafo_ffmpeg.ts';

const CRUZAMENTO_S = 4;
const LUFS_SEM_VOZ = -20;
const LUFS_DO_SILENCIO = -69;
const ATAQUE_DA_REDUCAO_MS = 60;
const SOLTURA_DA_REDUCAO_MS = 900;

export const filtroDaReducao = (ajustes: MixagemPerfil): string =>
  `sidechaincompress=threshold=${ajustes.musica_reducao_limite}:ratio=${ajustes.musica_reducao_razao}` +
  `:attack=${ATAQUE_DA_REDUCAO_MS}:release=${SOLTURA_DA_REDUCAO_MS}:makeup=1`;

export const filtroDasPontas = (totalSeg: number): string =>
  `afade=t=in:d=1.2,afade=t=out:st=${Math.max(0, totalSeg - 2.2).toFixed(3)}:d=2.2`;

// O fim de uma volta cruza com o começo da outra.
async function emendarDuasVoltas(blocoAbs: string, destino: string, cruzamento: number): Promise<void> {
  const grafo = grafoDeArquivos(blocoAbs, blocoAbs);
  grafo.filtros.push(
    `[0:a]${PREPARO_DO_AUDIO}[ida]`,
    `[1:a]${PREPARO_DO_AUDIO}[volta]`,
    `[ida][volta]acrossfade=d=${cruzamento.toFixed(3)}[emendada]`,
  );
  await gravarNo(grafo, '[emendada]', destino);
}

// Faixa mais curta que o vídeo repete. O bloco dobra a cada passo: a linha de comando não cresce.
export async function montarMusicaContinua(faixaAbs: string, totalSeg: number, destino: string): Promise<void> {
  let duracao = await medirDuracaoAudio(faixaAbs);
  if (duracao <= 0) throw new Error(`Não foi possível ler a duração da música "${faixaAbs}".`);
  const cruzamento = Math.min(CRUZAMENTO_S, duracao / 3);
  const blocos: string[] = [];
  while (duracao < totalSeg) {
    const dobrado = `${destino}.bloco${blocos.length}.wav`;
    await emendarDuasVoltas(blocos.at(-1) ?? faixaAbs, dobrado, cruzamento);
    blocos.push(dobrado);
    duracao = 2 * duracao - cruzamento;
  }
  const grafo = grafoDeArquivos(blocos.at(-1) ?? faixaAbs);
  grafo.filtros.push(`[0:a]${PREPARO_DO_AUDIO},apad,atrim=0:${totalSeg.toFixed(3)},${filtroDasPontas(totalSeg)}[continua]`);
  await gravarNo(grafo, '[continua]', destino);
  for (const bloco of blocos) rmSync(bloco, { force: true });
}

async function medirLufs(grafo: GrafoDeAudio, no: string): Promise<number | null> {
  const filtros = [...grafo.filtros, `${no}ebur128=framelog=quiet[medida]`];
  const log = await rodarFfmpeg(
    [...grafo.entradas, '-filter_complex', filtros.join(';'), '-map', '[medida]', '-f', 'null', '-'],
    'info',
  );
  const lufs = lerResumoEbur128(log).lufs_integrado;
  return lufs !== null && lufs > LUFS_DO_SILENCIO ? lufs : null;
}

function grafoDeArquivos(...arquivos: string[]): GrafoDeAudio {
  const grafo = criarGrafo();
  for (const arquivo of arquivos) grafo.adicionar(['-i', arquivo]);
  return grafo;
}

const paraGanho = (db: number): number => 10 ** (db / 20);

async function medirSobAVoz(musicaWav: string, vozWav: string, falas: FalaTimeline[], fps: number, ajustes: MixagemPerfil) {
  const reducao = grafoDeArquivos(musicaWav, vozWav);
  reducao.filtros.push(`[0:a][1:a]${filtroDaReducao(ajustes)}[sob]`);
  const [voz, musica] = await Promise.all([
    medirLufsNaFala(grafoDeArquivos(vozWav), '[0:a]', falas, fps),
    medirLufsNaFala(reducao, '[sob]', falas, fps),
  ]);
  // Áudio sem nenhuma fala marcada: vale o arquivo inteiro.
  if (falas.length) return { voz, musica };
  return { voz: await medirLufs(grafoDeArquivos(vozWav), '[0:a]'), musica: await medirLufs(reducao, '[sob]') };
}

// O volume do roteiro vale. Sem ele, a medida da faixa decide.
export async function escolherVolumeDaMusica(opcoes: {
  musicaWav: string;
  vozWav: string | null;
  falas: FalaTimeline[];
  fps: number;
  ajustes: MixagemPerfil;
  volumeDoRoteiro?: number;
}): Promise<{ volume: number; musica_abaixo_da_voz_db?: number }> {
  const { musicaWav, vozWav, falas, fps, ajustes, volumeDoRoteiro } = opcoes;
  if (!vozWav) {
    if (volumeDoRoteiro !== undefined) return { volume: volumeDoRoteiro };
    const faixa = await medirLufs(grafoDeArquivos(musicaWav), '[0:a]');
    return { volume: faixa === null ? 1 : paraGanho(LUFS_SEM_VOZ - faixa) };
  }
  const { voz, musica } = await medirSobAVoz(musicaWav, vozWav, falas, fps, ajustes);
  if (voz === null || musica === null) return { volume: volumeDoRoteiro ?? 1 };
  const volume = volumeDoRoteiro ?? paraGanho(voz - ajustes.musica_abaixo_da_voz_db - musica);
  // Música muda (`volume=0`) não tem distância para a voz.
  if (volume <= 0) return { volume };
  const abaixo = voz - (musica + 20 * Math.log10(volume));
  return { volume, musica_abaixo_da_voz_db: Math.round(abaixo * 10) / 10 };
}
