// Volume de um barramento só durante a fala, para qualquer número de falas.
import type { FalaTimeline } from '../contratos.ts';
import { lerLeiturasMomentaneas } from '../render/medicoes_de_midia.ts';
import { rodarFfmpeg, type GrafoDeAudio } from './grafo_ffmpeg.ts';

const PORTAO_ABSOLUTO_LUFS = -70;
const PORTAO_RELATIVO_LU = 10;
// O bloco momentâneo dura 400 ms e o seu meio fica 100 ms antes do tempo lido.
const ATRASO_DO_MEIO_DO_BLOCO_S = 0.1;

const mediaEmLufs = (blocos: number[]): number =>
  10 * Math.log10(blocos.reduce((soma, db) => soma + 10 ** (db / 10), 0) / blocos.length);

// A mesma conta do volume integrado (BS.1770), feita só com os blocos da fala.
function calcularVolumeDosBlocos(blocos: number[]): number | null {
  const audiveis = blocos.filter((db) => db > PORTAO_ABSOLUTO_LUFS);
  if (!audiveis.length) return null;
  const portao = mediaEmLufs(audiveis) - PORTAO_RELATIVO_LU;
  return mediaEmLufs(audiveis.filter((db) => db > portao));
}

export async function medirLufsNaFala(grafo: GrafoDeAudio, no: string, falas: FalaTimeline[], fps: number): Promise<number | null> {
  const filtros = [...grafo.filtros, `${no}ebur128=metadata=1:framelog=quiet,ametadata=print:key=lavfi.r128.M:file=-[medida]`];
  const saida = await rodarFfmpeg([...grafo.entradas, '-filter_complex', filtros.join(';'), '-map', '[medida]', '-f', 'null', '-']);
  const naFala = (t: number) => falas.some((f) => t >= f.inicio / fps && t <= (f.inicio + f.duracao) / fps);
  const blocos = lerLeiturasMomentaneas(saida).filter((l) => naFala(l.t - ATRASO_DO_MEIO_DO_BLOCO_S));
  return calcularVolumeDosBlocos(blocos.map((l) => l.db));
}
