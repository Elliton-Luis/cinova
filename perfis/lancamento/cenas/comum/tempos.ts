// Quando cada coisa acontece, em segundos. As cenas animam e o foley toca pelos mesmos números.
import { txt } from '../../../_base/leitura_de_params.ts';
import { lerItens, type Params } from './parametros.ts';

// A faixa do exemplo tem 130 batidas por minuto: os movimentos caem nela.
export const BATIDA = 60 / 130;
const b = (n: number): number => n * BATIDA;

const PARADO_NO_FIM_S = 3.05;

// Cena mais curta que a de referência anda mais depressa, para nada ficar pela metade.
const ajuste = (fim: number, referencia: number): number => Math.min(1, fim / referencia);

export function temposDoGancho(fim: number) {
  const k = ajuste(fim, b(8));
  return { virada: b(3) * k, saida: Math.max(0, fim - b(1.3) * k) };
}

export function temposDaTela(fim: number, total: number) {
  const k = ajuste(fim, b(12));
  const cartoes = Array.from({ length: total }, (_, i) => (b(1) + i * b(total > 3 ? 0.75 : 1)) * k);
  return { cartoes, botao: b(5.5) * k, toque: Math.max(0, fim - b(1.3) * k) };
}

export function temposDaAcao(fim: number, letras: number) {
  const k = ajuste(fim, b(13));
  const campo = b(2) * k;
  const inicio = b(3) * k;
  const passo = Math.min(b(0.75), (b(4) / Math.max(1, letras))) * k;
  const digita = Array.from({ length: letras }, (_, i) => inicio + i * passo);
  const aperta = Math.max(inicio + letras * passo + b(1.5) * k, b(9) * k);
  return { campo, digita, aperta, pronto: aperta + b(0.5) * k };
}

export function temposDoResultado(fim: number) {
  const k = ajuste(fim, b(11));
  return { novo: b(1.5) * k, aviso: b(4) * k, perto: b(5) * k };
}

export function temposDoFinal(fim: number) {
  const k = Math.min(1, Math.max(0.3, (fim - PARADO_NO_FIM_S) / b(3.2)));
  return { marca: 0, chamada: b(0.75) * k, apoio: b(1) * k, toque: b(2) * k, repouso: b(3) * k };
}

export const letrasDigitadas = (p: Params): string[] => Array.from(txt(p, 'digitado')).slice(0, 24);

export type Instantes = (p: Params, duracao: number, fps: number) => Record<string, number[]>;
const q = (fps: number, ...s: number[]) => s.map((v) => Math.round(v * fps));
const fimDe = (duracao: number, fps: number) => (duracao - 1) / fps;

export const sonsDoGancho: Instantes = (_p, duracao, fps) => {
  const { virada, saida } = temposDoGancho(fimDe(duracao, fps));
  return { entrada: [0], virada: q(fps, virada), saida: q(fps, saida) };
};

export const sonsDaTela: Instantes = (p, duracao, fps) => {
  const { cartoes, toque } = temposDaTela(fimDe(duracao, fps), lerItens(p).length);
  return { cartoes: q(fps, ...cartoes), toque: q(fps, toque) };
};

export const sonsDaAcao: Instantes = (p, duracao, fps) => {
  const { campo, digita, aperta, pronto } = temposDaAcao(fimDe(duracao, fps), letrasDigitadas(p).length);
  return { toque: q(fps, campo, aperta), digita: q(fps, ...digita), pronto: q(fps, pronto) };
};

export const sonsDoResultado: Instantes = (_p, duracao, fps) => {
  const { novo, aviso } = temposDoResultado(fimDe(duracao, fps));
  return { novo: q(fps, novo), aviso: q(fps, aviso) };
};

export const sonsDoFinal: Instantes = (_p, duracao, fps) => ({ entrada: [0], toque: q(fps, temposDoFinal(fimDe(duracao, fps)).toque) });
