// params:
//   texto="Seu cliente / passou direto.": letras enormes; " / " quebra a linha
//   destaque="passou direto.": trecho em cor, com a maior letra
//   riscado="": trecho que recebe um risco grosso depois da entrada
//   fundo=vermelho: creme, tinta, principal, secundaria ou apoio
//   figura="": pedestre ou olho
//   produto="": desenho grande do que se vende; vale no lugar da figura
//   cobre="": cor que cobre a tela no fim, para o corte
import { txt, type PropsCena } from '../../_base/params.ts';
import { Cartaz } from './comum/cartaz.tsx';
import { lerProduto } from './comum/parametros.ts';
import { useQuadro, type Caixa } from './comum/quadro.ts';
import { temposDoGancho } from './comum/tempos.ts';
import { Titular } from './comum/titular.tsx';
import { Figura, lerFigura } from './desenhos/figura.tsx';
import { Produto } from './desenhos/produto.tsx';

// Em pé, texto em cima e desenho embaixo; deitado, o texto fica com dois terços da largura.
const LARGURA_MINIMA_DAS_LETRAS = 0.61; // da largura útil
function caixas(area: Caixa, deitado: boolean, temFigura: boolean, parteDasLetras: number): { letras: Caixa; figura: Caixa } {
  if (!temFigura) return { letras: deitado ? area : { ...area, y: area.y + 80, h: area.h - 160 }, figura: area };
  if (deitado) {
    const w = Math.round(area.w * 0.67);
    return { letras: { ...area, w }, figura: { ...area, x: area.x + w + 40, w: area.w - w - 40 } };
  }
  const h = Math.round(area.h * parteDasLetras);
  return { letras: { ...area, h }, figura: { x: area.x, y: area.y + h + 40, w: area.w, h: area.h - h - 40 } };
}

export default function VendaGancho({ params, duracao, vez }: PropsCena) {
  const { fps, area, deitado, quadro } = useQuadro();
  const produto = lerProduto(params);
  const figura = produto ? null : lerFigura(params.figura);
  const temDesenho = Boolean(figura ?? produto);
  // O produto aparece maior que a figura: as letras cedem um pouco de altura.
  const { letras, figura: caixaDaFigura } = caixas(area, deitado, temDesenho, produto ? 0.45 : 0.49);
  const [riscarEm] = temposDoGancho(params, duracao, fps).riscado;
  // O quadro inteiro aproxima devagar: nada fica parado.
  const perto = 1 + (quadro / Math.max(1, duracao)) * 0.025;
  return (
    <Cartaz params={params} padrao="vermelho" centro={temDesenho && !deitado ? 0.72 : 0.5}>
      {(cores) => (
        <div style={{ position: 'absolute', inset: 0, transform: `scale(${perto})` }}>
          {figura ? <Figura nome={figura} caixa={caixaDaFigura} /> : null}
          {produto ? <Produto nome={produto} caixa={caixaDaFigura} fundo={cores.fundo} vez={vez} sangrar={!deitado} /> : null}
          <Titular texto={txt(params, 'texto')} destaque={txt(params, 'destaque')} riscado={txt(params, 'riscado')} riscarEm={riscarEm} caixa={letras} cores={cores} larguraMinima={area.w * LARGURA_MINIMA_DAS_LETRAS} />
        </div>
      )}
    </Cartaz>
  );
}
