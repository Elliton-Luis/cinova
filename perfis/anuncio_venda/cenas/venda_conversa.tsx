// params:
//   mensagens="Oi!;Quanto custa?": de 2 a 5 mensagens de clientes (obrigatório)
//   texto="É aqui que a venda começa.": título
//   fundo=verde: creme, tinta, principal, secundaria ou apoio
//   cobre="": cor que cobre a tela no fim, para o corte
import { txt, type PropsCena } from '../../_base/params.ts';
import { Cartaz } from './comum/cartaz.tsx';
import { COR } from './comum/paleta.ts';
import { lerLista } from './comum/parametros.ts';
import { mola, useQuadro, type Caixa } from './comum/quadro.ts';
import { temposDaConversa } from './comum/tempos.ts';
import { Titular } from './comum/titular.tsx';
import { Celular, telaDoCelular } from './desenhos/celular.tsx';
import { Mensagem } from './desenhos/mensagem.tsx';
import { Sino } from './desenhos/sino.tsx';

const TOPO_DAS_MENSAGENS = 204;

function caixas(area: Caixa, deitado: boolean): { titulo: Caixa; celular: Caixa } {
  if (deitado) {
    const meio = area.w / 2;
    return { titulo: { ...area, w: meio - 60 }, celular: { x: area.x + meio + (meio - 660) / 2, y: area.y, w: 660, h: area.h } };
  }
  return { titulo: { ...area, h: 370 }, celular: { x: area.x + 100, y: area.y + 405, w: area.w - 200, h: area.h - 405 } };
}

function Escrevendo({ largura }: { largura: number }) {
  const { quadro, fps } = useQuadro();
  return (
    <div style={{ position: 'absolute', left: largura / 2 - 63, bottom: 20, display: 'flex', gap: 24 }}>
      {[0, 1, 2].map((i) => (
        <div key={i} style={{ width: 26, height: 26, borderRadius: 13, background: COR.tinta, transform: `translateY(${Math.sin((quadro / fps) * 9 - i) * 9}px)` }} />
      ))}
    </div>
  );
}

// Os bilhetes passam das bordas do celular: a mensagem é o que se lê.
function Bilhetes({ mensagens, chegadas, celular }: { mensagens: string[]; chegadas: number[]; celular: Caixa }) {
  const { quadro, fps, deitado } = useQuadro();
  const linhas = Math.max(4, mensagens.length);
  const altura = Math.min(170, (telaDoCelular(celular).h - TOPO_DAS_MENSAGENS - 66) / linhas - 20);
  const sobra = deitado ? 40 : 76;
  return (
    <>
      {mensagens.map((texto, i) => {
        const entra = mola(quadro, fps, chegadas[i], 0.6);
        const topo = celular.y + TOPO_DAS_MENSAGENS + 24 + i * (altura + 20);
        return entra > 0 ? (
          <div key={i} style={{ position: 'absolute', left: celular.x - sobra, top: topo, transform: `translateY(${(1 - entra) * 70}px) scale(${0.7 + 0.3 * entra}) rotate(${i % 2 ? 1 : -1}deg)` }}>
            <Mensagem texto={texto} ordem={i} largura={celular.w + 2 * sobra} altura={altura} />
          </div>
        ) : null;
      })}
    </>
  );
}

export default function VendaConversa({ params, duracao }: PropsCena) {
  const { quadro, fps, area, deitado } = useQuadro();
  const em = caixas(area, deitado);
  const mensagens = lerLista(params, 'mensagens');
  const chegadas = temposDaConversa(params, duracao, fps).mensagens;
  const tela = telaDoCelular(em.celular);
  const chegou = chegadas.filter((c) => quadro >= c).length;
  const desde = quadro - (chegadas[chegou - 1] ?? Number.POSITIVE_INFINITY);
  const treme = desde >= 0 && desde < 8 ? Math.sin(desde * 2.4) * (8 - desde) : 0;
  return (
    <Cartaz params={params} padrao="verde">
      {(cores) => (
        <>
          <Titular texto={txt(params, 'texto')} destaque={txt(params, 'destaque')} caixa={em.titulo} cores={cores} />
          <div style={{ position: 'absolute', inset: 0, transform: `translateX(${treme}px)` }}>
            <Celular caixa={em.celular}>
              <Sino largura={tela.w} novas={chegou} desde={desde} />
              <Escrevendo largura={tela.w} />
            </Celular>
            <Bilhetes mensagens={mensagens} chegadas={chegadas} celular={em.celular} />
          </div>
        </>
      )}
    </Cartaz>
  );
}
