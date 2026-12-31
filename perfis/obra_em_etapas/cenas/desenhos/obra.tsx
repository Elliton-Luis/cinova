// Escolhe o desenho pela obra pedida.
import type { Obra } from '../comum/parametros.ts';
import { ObraCasa, type PropsDaObra } from './obra_casa.tsx';
import { ObraPredio } from './obra_predio.tsx';
import { ObraRua } from './obra_rua.tsx';

const DESENHOS = { casa: ObraCasa, predio: ObraPredio, rua: ObraRua };

export function DesenhoDaObra({ obra, ...props }: PropsDaObra & { obra: Obra }) {
  const Desenho = DESENHOS[obra];
  return <Desenho {...props} />;
}
