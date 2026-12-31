// Quadro de cada ação das cenas de venda. O desenho e o foley leem daqui.
import { txt } from '../../../_base/leitura_de_params.ts';
import { lerLista, type Params } from './parametros.ts';

export type Acoes = Record<string, number[]>;
export type TemposDaCena = (params: Params, duracao: number, fps: number) => Acoes;

const emSerie = (quantos: number, primeiro: number, passo: number): number[] =>
  Array.from({ length: quantos }, (_, i) => Math.round(primeiro + i * passo));

// O passo ideal encolhe para a série caber até `limite`.
const passoQueCabe = (ideal: number, primeiro: number, limite: number, passos: number): number =>
  Math.min(ideal, Math.max(1, (limite - primeiro) / Math.max(1, passos)));

export const temposDoGancho = ((p, duracao, fps) => ({
  batida: [0],
  riscado: txt(p, 'riscado') ? [Math.round(Math.min(1.1 * fps, duracao * 0.45))] : [],
})) satisfies TemposDaCena;

export const temposDoFeed = ((p, duracao, fps) => {
  const parada = Math.round(duracao * 0.5);
  const quantas = lerLista(p, 'publicacoes').length;
  return { publicacoes: emSerie(quantas, 0.1 * fps, (parada * 0.6) / Math.max(1, quantas)), parada: [parada] };
}) satisfies TemposDaCena;

export const temposDaConversa = ((p, duracao, fps) => {
  const quantas = lerLista(p, 'mensagens').length;
  const primeira = 0.1 * fps;
  return { mensagens: emSerie(quantas, primeira, passoQueCabe(0.75 * fps, primeira, duracao * 0.66, quantas - 1)) };
}) satisfies TemposDaCena;

export const temposDaOferta = ((_p, duracao, fps) => ({
  toque: [Math.round(Math.min(1.8 * fps, duracao * 0.45))],
})) satisfies TemposDaCena;
