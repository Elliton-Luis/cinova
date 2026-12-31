// Traço constante de todos os desenhos, em unidades do mundo.
import type { Cores } from '../comum/cores.ts';

export const TRACO = 3;
export const contorno = (c: Cores, largura = TRACO) => ({ stroke: c.tinta, strokeWidth: largura, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const });

export type Desenho = { c: Cores; p: number; meia: number };
