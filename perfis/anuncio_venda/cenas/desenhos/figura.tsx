// `figura=`: o desenho que acompanha o gancho.
import type { Caixa } from '../comum/quadro.ts';
import { Olho } from './olho.tsx';
import { Pedestre } from './pedestre.tsx';
import { Desenho } from './traco.tsx';

const FIGURAS = {
  pedestre: { largura: 760, altura: 620, Peca: Pedestre },
  olho: { largura: 900, altura: 640, Peca: Olho },
};

export type NomeDaFigura = keyof typeof FIGURAS;

export const lerFigura = (nome: unknown): NomeDaFigura | null =>
  typeof nome === 'string' && Object.hasOwn(FIGURAS, nome) ? (nome as NomeDaFigura) : null;

export function Figura({ nome, caixa }: { nome: NomeDaFigura; caixa: Caixa }) {
  const { largura, altura, Peca } = FIGURAS[nome];
  return (
    <Desenho caixa={caixa} largura={largura} altura={altura}>
      <Peca />
    </Desenho>
  );
}
