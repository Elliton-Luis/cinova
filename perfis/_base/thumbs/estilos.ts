import { desenharCarimbo } from './carimbo.ts';
import type { EstiloDeThumb } from './catalogo.ts';
import { desenharCruza } from './cruza.ts';
import { desenharDesmorona } from './desmorona.ts';
import { desenharObjeto } from './objeto.ts';
import { desenharPapel } from './papel.ts';
import type { Desenho } from './pincel.ts';
import { desenharRisco } from './risco.ts';

export const DESENHOS: Record<EstiloDeThumb, Desenho> = {
  risco: desenharRisco,
  carimbo: desenharCarimbo,
  desmorona: desenharDesmorona,
  cruza: desenharCruza,
  papel: desenharPapel,
  objeto: desenharObjeto,
};
