import { statSync } from 'node:fs';
import { executarProcesso } from '../../ambiente/processos.ts';
import { conferirTempoDoTs } from './conferir_tempo_do_ts.ts';
import { FalhaDeExtracao } from './falha_de_extracao.ts';

// Uma lista de reprodução pode apontar para a rede: o FFmpeg só abre arquivos locais.
export const SO_ARQUIVOS_LOCAIS = ['-protocol_whitelist', 'file'];

export type Origem = {
  caminho: string;
  tamanho_bytes: number;
  duracao_s: number;
  largura: number | null;
  altura: number | null;
  fps: number | null;
};

export type OrigemLida = { origem: Origem; faixas_de_audio: number; instante_zero_s: number };

type Fluxo = {
  codec_type?: string;
  width?: number;
  height?: number;
  avg_frame_rate?: string;
  r_frame_rate?: string;
  disposition?: { attached_pic?: number };
  side_data_list?: { rotation?: number }[];
};

type Sondagem = { streams?: Fluxo[]; format?: { format_name?: string; duration?: string; start_time?: string } };

// Uma lista junta outros arquivos, que o usuário não pediu.
const FORMATOS_DE_LISTA = ['hls', 'concat', 'dash'];

async function sondar(caminho: string): Promise<Sondagem> {
  const r = await executarProcesso('ffprobe', [
    '-v', 'error', ...SO_ARQUIVOS_LOCAIS, '-show_streams', '-show_format', '-of', 'json', caminho,
  ]);
  if (r.codigo !== 0) throw new FalhaDeExtracao('arquivo_invalido', 'O FFmpeg não abre o arquivo.');
  return JSON.parse(r.saida) as Sondagem;
}

// Gravação interrompida ou do navegador não declara a duração. Lê os pacotes, sem decodificar.
async function medirFimPelosPacotes(caminho: string): Promise<number> {
  const r = await executarProcesso('ffprobe', [
    '-v', 'error', ...SO_ARQUIVOS_LOCAIS,
    '-show_entries', 'packet=pts_time,duration_time', '-of', 'csv=p=0', caminho,
  ]);
  if (r.codigo !== 0) return 0;
  return r.saida.split('\n').reduce((fim, linha) => {
    const [instante, duracao] = linha.split(',').map(Number);
    const fimDoPacote = instante! + (duracao || 0);
    return fimDoPacote > fim ? fimDoPacote : fim;
  }, 0);
}

function lerQuadrosPorSegundo({ avg_frame_rate, r_frame_rate }: Fluxo): number | null {
  for (const taxa of [avg_frame_rate, r_frame_rate]) {
    const [quadros, segundos] = (taxa ?? '').split('/').map(Number);
    if (quadros && segundos) return Math.round((quadros / segundos) * 1000) / 1000;
  }
  return null;
}

// Largura e altura são as que o tocador mostra, já com a rotação.
function lerImagem(video: Fluxo | undefined): Pick<Origem, 'largura' | 'altura' | 'fps'> {
  if (!video?.width || !video.height) return { largura: null, altura: null, fps: null };
  const rotacao = video.side_data_list?.find((dado) => dado.rotation !== undefined)?.rotation ?? 0;
  const deitado = Math.abs(rotacao) % 180 === 90;
  return {
    largura: deitado ? video.height : video.width,
    altura: deitado ? video.width : video.height,
    fps: lerQuadrosPorSegundo(video),
  };
}

export async function lerOrigem(caminho: string): Promise<OrigemLida> {
  const { streams = [], format } = await sondar(caminho);
  const formatos = format?.format_name?.split(',') ?? [];
  if (formatos.some((nome) => FORMATOS_DE_LISTA.includes(nome))) {
    throw new FalhaDeExtracao('arquivo_invalido', 'O arquivo é uma lista de outros arquivos.');
  }
  const faixas = streams.filter((fluxo) => fluxo.codec_type === 'audio').length;
  if (!faixas) throw new FalhaDeExtracao('sem_som', 'O arquivo não tem faixa de áudio.');
  if (formatos.includes('mpegts')) await conferirTempoDoTs(caminho, SO_ARQUIVOS_LOCAIS);
  const inicio = Number(format?.start_time) || 0;
  const duracao = Number(format?.duration) || Math.round(((await medirFimPelosPacotes(caminho)) - inicio) * 1000) / 1000;
  if (!(duracao > 0)) throw new FalhaDeExtracao('arquivo_invalido', 'O arquivo tem duração 0.');
  const video = streams.find((fluxo) => fluxo.codec_type === 'video' && !fluxo.disposition?.attached_pic);
  return {
    origem: { caminho, tamanho_bytes: statSync(caminho).size, duracao_s: duracao, ...lerImagem(video) },
    faixas_de_audio: faixas,
    instante_zero_s: inicio,
  };
}
