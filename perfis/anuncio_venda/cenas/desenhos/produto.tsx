// `produto=`: o que o cliente do cliente compra, grande e em cores chapadas. Cada um tem um movimento.
import { useId } from 'react';
import { usePaleta } from '../comum/cores_do_tema.ts';
import { contraste, COR } from '../comum/paleta.ts';
import type { NomeDoProduto } from '../comum/parametros.ts';
import { useQuadro, type Caixa } from '../comum/quadro.ts';
import { Casa, Carro, Sacola } from './bens.tsx';
import { Cafe, Hamburguer, Pizza } from './comida.tsx';
import type { Peca } from './peca.ts';
import { Ferramenta, Haltere, Tesoura } from './servicos.tsx';
import { Desenho } from './traco.tsx';

const PECAS: Record<NomeDoProduto, Peca> = {
  pizza: Pizza,
  hamburguer: Hamburguer,
  cafe: Cafe,
  haltere: Haltere,
  tesoura: Tesoura,
  casa: Casa,
  carro: Carro,
  ferramenta: Ferramenta,
  sacola: Sacola,
};

// O mesmo produto em outra cena muda de tamanho, ângulo e ritmo. A segunda vez é um detalhe de perto.
type Variacao = { escala: number; giro: number; espelho: 1 | -1; ritmo: number; fase: number; detalhe?: boolean };
const VARIACOES: Variacao[] = [
  { escala: 1, giro: 0, espelho: 1, ritmo: 1, fase: 0 },
  { escala: 2.6, giro: -8, espelho: 1, ritmo: 0.7, fase: 0.45, detalhe: true },
  { escala: 0.94, giro: -15, espelho: 1, ritmo: 1.3, fase: 0.2 },
  { escala: 1.06, giro: 11, espelho: -1, ritmo: 0.85, fase: 0.9 },
];
// O ponto de cada desenho que o detalhe aproxima.
const FOCO: Record<NomeDoProduto, [number, number]> = {
  pizza: [420, 260],
  hamburguer: [330, 410],
  cafe: [320, 320],
  haltere: [500, 350],
  tesoura: [330, 290],
  casa: [250, 420],
  carro: [470, 440],
  ferramenta: [220, 420],
  sacola: [330, 410],
};

// Contorno claro em volta de tudo: num fundo escuro, o traço de tinta não separa o desenho.
const CONTORNO_CLARO = [[5, 0], [-5, 0], [0, 5], [0, -5]].map(([x, y]) => `drop-shadow(${x}px ${y}px 0 ${COR.creme})`).join(' ');

export function Produto({ nome, caixa, fundo, vez = 0, sangrar }: { nome: NomeDoProduto; caixa: Caixa; fundo: string; vez?: number; sangrar?: boolean }) {
  const { quadro, fps, largura, altura } = useQuadro();
  const Desenhado = PECAS[nome];
  const { COR: doTema } = usePaleta();
  const lente = `lente-${useId().replace(/\W/g, '')}`;
  const como = VARIACOES[vez % VARIACOES.length];
  // Dentro da lente o fundo é claro: o contorno claro não faz falta.
  const escuro = !como.detalhe && contraste(fundo, COR.tinta) < 3;
  const [fx, fy] = como.detalhe ? FOCO[nome] : [330, 340];
  // O detalhe abre numa janela larga, maior que o desenho inteiro: é o quadro de perto.
  const larguraDaJanela = Math.min(900, caixa.w / Math.min(caixa.w / 660, caixa.h / 620)) - 24;
  const janela = { x: 330 - larguraDaJanela / 2, y: 10, width: larguraDaJanela, height: 600, rx: 56 };
  const peca = (
    <g transform={`translate(330 ${como.detalhe ? 310 : 340}) rotate(${como.giro}) scale(${como.escala * como.espelho} ${como.escala}) translate(${-fx} ${-fy})`}>
      <Desenhado t={(quadro / fps) * como.ritmo + como.fase} escuro={escuro || como.giro !== 0} />
    </g>
  );
  const fundoDoDetalhe = fundo.toUpperCase() === COR.creme ? doTema.amarelo : COR.creme;
  // No gancho em pé, o detalhe toma a tela do desenho até as bordas: é um corte de perto.
  if (como.detalhe && sangrar) {
    const topo = caixa.y - 16;
    return (
      <svg viewBox="0 0 660 620" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', left: -20, top: topo, width: largura + 40, height: altura - topo + 40, background: fundoDoDetalhe, borderTop: `18px solid ${COR.tinta}` }}>
        <g transform={`translate(330 260) scale(0.62) translate(-330 -310)`}>{peca}</g>
      </svg>
    );
  }
  return (
    <Desenho caixa={caixa} largura={660} altura={620} filtro={escuro ? CONTORNO_CLARO : undefined}>
      {como.detalhe ? (
        <>
          <clipPath id={lente}>
            <rect {...janela} />
          </clipPath>
          <rect {...janela} fill={fundoDoDetalhe} />
          <g clipPath={`url(#${lente})`}>{peca}</g>
          <rect {...janela} fill="none" stroke={COR.tinta} strokeWidth={18} />
        </>
      ) : (
        peca
      )}
    </Desenho>
  );
}
