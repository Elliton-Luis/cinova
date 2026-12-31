// params:
//   texto="Mais um post igual.": título (obrigatório)
//   publicacoes="Promoção!;Bom dia!": até 5 publicações ignoradas
//   parada="Peraí. O que é isso?": a publicação que faz o dedo parar
//   produto="": o desenho que aparece na publicação que faz parar
//   fundo=creme: creme, tinta, principal, secundaria ou apoio
//   cobre="": cor que cobre a tela no fim, para o corte
import { interpolate } from 'remotion';
import { CLAMP, txt, type PropsCena } from '../../_base/params.ts';
import { Cartaz } from './comum/cartaz.tsx';
import { COR } from './comum/paleta.ts';
import { lerLista, lerProduto } from './comum/parametros.ts';
import { mola, useQuadro, type Caixa } from './comum/quadro.ts';
import { temposDoFeed } from './comum/tempos.ts';
import { Titular } from './comum/titular.tsx';
import { Celular, telaDoCelular } from './desenhos/celular.tsx';
import { DestaqueDoFeed } from './desenhos/destaque_do_feed.tsx';
import { Mao } from './desenhos/mao.tsx';
import { Publicacao } from './desenhos/publicacao.tsx';

// Em pé, título sobre o celular; deitado, duas metades.
function caixas(area: Caixa, deitado: boolean): { titulo: Caixa; celular: Caixa } {
  if (deitado) {
    const meio = area.w / 2;
    return { titulo: { ...area, w: meio - 60 }, celular: { x: area.x + meio + (meio - 520) / 2, y: area.y, w: 520, h: area.h } };
  }
  return { titulo: { ...area, h: 360 }, celular: { x: area.x + (area.w - 640) / 2, y: area.y + 400, w: 640, h: area.h - 400 } };
}

// `coberta`: a legenda que sai do celular quando o cartão dela cresce por cima.
function Rolagem({ itens, celular, parada, coberta }: { itens: string[]; celular: Caixa; parada: number; coberta: string }) {
  const { quadro } = useQuadro();
  const tela = telaDoCelular(celular);
  const altura = Math.round(tela.h * 0.62);
  // Para com a última publicação no centro da tela; a rolagem freia ao chegar.
  const destino = (itens.length - 1) * altura - (tela.h - altura) / 2;
  const andou = 1 - (1 - interpolate(quadro, [0, parada], [0, 1], CLAMP)) ** 2.4;
  return (
    <div style={{ position: 'absolute', top: -andou * destino }}>
      {[...itens, itens[0] ?? ''].map((texto, i) => (
        <Publicacao key={i} texto={quadro >= parada && texto === coberta ? '' : texto} variante={i} largura={tela.w} altura={altura} />
      ))}
    </div>
  );
}

function Dedo({ celular, parada }: { celular: Caixa; parada: number }) {
  const { quadro, fps } = useQuadro();
  const volta = Math.round(fps * 0.36);
  const p = (quadro % volta) / volta;
  const sobe = quadro < parada - 4 ? 1 - (1 - p) ** 2 : 0;
  const sai = mola(quadro, fps, parada + 6, 1);
  return <Mao x={celular.x + celular.w * 0.8 + sai * 260} y={celular.y + celular.h * 0.84 - sobe * 220 + sai * 900} escala={0.9} />;
}

export default function VendaFeed({ params, duracao, vez }: PropsCena) {
  const { quadro, fps, area, deitado, largura } = useQuadro();
  const em = caixas(area, deitado);
  const [parada] = temposDoFeed(params, duracao, fps).parada;
  const cresce = mola(quadro, fps, parada, 0.8);
  const escolhida = txt(params, 'parada');
  const itens = [...lerLista(params, 'publicacoes'), escolhida].filter(Boolean);
  const w = Math.min(em.celular.w * 1.34, largura - 140);
  const h = w * 0.94;
  const meio = { x: em.celular.x + em.celular.w / 2, y: em.celular.y + em.celular.h / 2 };
  return (
    <Cartaz params={params} padrao="creme">
      {(cores) => (
        <>
          <Titular texto={txt(params, 'texto')} destaque={txt(params, 'destaque')} caixa={em.titulo} cores={cores} />
          <Celular caixa={em.celular}>
            <Rolagem itens={itens} celular={em.celular} parada={parada} coberta={escolhida} />
            <div style={{ position: 'absolute', inset: 0, background: COR.tinta, opacity: quadro >= parada ? 0.6 * Math.min(1, cresce) : 0 }} />
          </Celular>
          {quadro >= parada && escolhida ? (
            <DestaqueDoFeed texto={escolhida} caixa={{ x: meio.x - w / 2, y: meio.y - h / 2, w, h }} cresce={cresce} em={parada} produto={lerProduto(params)} vez={vez} />
          ) : null}
          <Dedo celular={em.celular} parada={parada} />
        </>
      )}
    </Cartaz>
  );
}
