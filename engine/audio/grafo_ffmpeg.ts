// Montagem de um filtergraph do FFmpeg: as entradas, os filtros e a execução.
import { executarProcesso } from '../ambiente/processos.ts';

export const SR_FINAL = 48000;
export const PREPARO_DO_AUDIO = `aresample=${SR_FINAL},aformat=channel_layouts=stereo`;

export type GrafoDeAudio = { entradas: string[]; filtros: string[]; adicionar: (args: string[]) => number };

export function criarGrafo(): GrafoDeAudio {
  const entradas: string[] = [];
  let proxima = 0;
  const adicionar = (args: string[]): number => {
    entradas.push(...args);
    return proxima++;
  };
  return { entradas, filtros: [], adicionar };
}

export function juntarNos(grafo: GrafoDeAudio, nos: string[], nome: string): string {
  if (nos.length === 1) return nos[0];
  grafo.filtros.push(`${nos.join('')}amix=inputs=${nos.length}:normalize=0:duration=longest[${nome}]`);
  return `[${nome}]`;
}

// Devolve a saída e o log, onde o ebur128 escreve as medidas.
export async function rodarFfmpeg(args: string[], nivel = 'error'): Promise<string> {
  const r = await executarProcesso('ffmpeg', ['-hide_banner', '-nostats', '-v', nivel, '-y', ...args]);
  if (r.codigo !== 0) {
    throw new Error(`FFmpeg falhou na mixagem de áudio: ${r.erro || r.saida}`);
  }
  return `${r.saida}\n${r.erro}`;
}

export async function gravarNo(grafo: GrafoDeAudio, no: string, destino: string): Promise<void> {
  await rodarFfmpeg([
    ...grafo.entradas, '-filter_complex', grafo.filtros.join(';'), '-map', no,
    '-ar', String(SR_FINAL), '-ac', '2', '-c:a', 'pcm_f32le', destino,
  ]);
}
