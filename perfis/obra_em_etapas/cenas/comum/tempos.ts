// Quando cada coisa acontece. As cenas animam e o foley toca pelos mesmos números.
import { lerNumero, lerObra, lerRotulos, type Obra, type Params } from './parametros.ts';

const INICIO_DA_OBRA_S = 0.25;
const PARADA_NO_FIM_S = 0.85;

export function temposDaEtapa(fim: number) {
  const comeca = Math.min(INICIO_DA_OBRA_S, fim * 0.1);
  const termina = Math.max(comeca + 0.2, fim - Math.min(PARADA_NO_FIM_S, fim * 0.25));
  return { comeca, termina, texto: comeca * 0.6 };
}

// Frações da construção em que cada etapa de cada obra faz barulho.
type Barulhos = Partial<Record<'batida' | 'metal' | 'madeira' | 'bloco' | 'deslize' | 'trava', number[]>>;
const ESCAVAR: Barulhos = { batida: [0.4, 0.55, 0.7, 0.85], madeira: [0.22, 0.3] };
const BARULHOS: Record<Obra, Barulhos[]> = {
  casa: [ESCAVAR, { metal: [0.14, 0.24], deslize: [0.36], madeira: [0.62], batida: [0.92] },
    { bloco: [0.24, 0.34, 0.44, 0.54], batida: [0.66, 0.73, 0.97], metal: [0.06] },
    { deslize: [0.1, 0.26], trava: [0.48, 0.56, 0.64], madeira: [0.72], bloco: [0.86] }],
  predio: [ESCAVAR, { batida: [0.14, 0.24, 0.34], metal: [0.44], deslize: [0.58], madeira: [0.74] },
    { bloco: [0.49, 0.62, 0.75, 0.88], batida: [0.55, 0.68, 0.81, 0.94], metal: [0.4] },
    { deslize: [0.12, 0.3], trava: [0.46, 0.56, 0.66], madeira: [0.76], bloco: [0.88] }],
  rua: [{ batida: [0.34, 0.5, 0.66, 0.82], madeira: [0.2] }, { batida: [0.2, 0.34, 0.48], metal: [0.6], deslize: [0.78] },
    { deslize: [0.12, 0.34], batida: [0.56, 0.66, 0.76] }, { deslize: [0.1, 0.3], bloco: [0.58, 0.66], trava: [0.78, 0.86] }],
};

export type Instantes = (p: Params, duracao: number, fps: number) => Record<string, number[]>;
const quadros = (fps: number, segundos: number[]) => segundos.map((v) => Math.round(v * fps));

export const sonsDaEtapa: Instantes = (p, duracao, fps) => {
  const fim = (duracao - 1) / fps;
  const { comeca, termina } = temposDaEtapa(fim);
  const quando = (fracao: number) => comeca + fracao * (termina - comeca);
  const barulhos = Object.entries(BARULHOS[lerObra(p)][lerNumero(p) - 1]);
  return {
    entrada: [0],
    rotulo: quadros(fps, lerRotulos(p).map((_, i) => quando(0.8) + i * 0.2)),
    ...Object.fromEntries(barulhos.map(([som, fracoes]) => [som, quadros(fps, fracoes.map(quando))])),
  };
};

export const sonsDoAntes: Instantes = (p, _duracao, fps) => ({
  entrada: [0],
  rotulo: quadros(fps, lerRotulos(p).map((_, i) => 0.9 + i * 0.45)),
});

export function temposDaComparacao(fim: number) {
  const k = Math.min(1, fim / 5);
  return { vai: [0.2 * k, 1.6 * k], volta: [1.7 * k, 2.7 * k], sai: [fim - 0.8 * k, fim - 0.05] } as const;
}

export const sonsDaComparacao: Instantes = (_p, duracao, fps) => {
  const { vai, volta, sai } = temposDaComparacao((duracao - 1) / fps);
  return { linha: quadros(fps, [vai[0], volta[0], sai[0]]) };
};

export const sonsDosDados: Instantes = (p, _duracao, fps) => ({
  numero: quadros(fps, Array.from({ length: String(p.itens ?? '').split(';').length }, (_, i) => 0.35 + i * 0.4).slice(0, 3)),
});

export const temposDaFinal = (segundos: number) => ({ luz: Math.min(0.7, segundos * 0.15), botao: Math.min(1.1, segundos * 0.25) });

export const sonsDaFinal: Instantes = (_p, duracao, fps) => {
  const { luz, botao } = temposDaFinal(duracao / fps);
  return { entrada: [0], luz: quadros(fps, [luz]), toque: quadros(fps, [botao]) };
};
