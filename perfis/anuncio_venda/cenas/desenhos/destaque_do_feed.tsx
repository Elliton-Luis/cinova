// A publicação que faz o dedo parar: cresce para fora do celular.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { COR } from '../comum/paleta.ts';
import type { NomeDoProduto } from '../comum/parametros.ts';
import { useQuadro, type Caixa } from '../comum/quadro.ts';
import { Titular } from '../comum/titular.tsx';
import { Produto } from './produto.tsx';

export function DestaqueDoFeed({ texto, caixa, cresce, em, produto, vez }: { vez?: number; texto: string; caixa: Caixa; cresce: number; em: number; produto: NomeDoProduto | null }) {
  const { quadro, fps } = useQuadro();
  const { FUNDOS } = usePaleta();
  const cartao = FUNDOS.vermelho;
  const t = Math.max(0, quadro - em) / fps;
  const { w, h } = caixa;
  const bater = 1 + Math.max(0, Math.sin(t * 6)) * 0.06;
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: w, height: h, background: cartao.fundo, border: `12px solid ${COR.tinta}`, boxSizing: 'border-box', overflow: 'hidden', boxShadow: `0 26px 0 ${COR.tinta}`, transform: `scale(${0.82 + 0.18 * cresce}) rotate(${(1 - cresce) * -5}deg)` }}>
      <svg width="100%" height="100%" viewBox="-200 -200 400 400" preserveAspectRatio="xMidYMid slice" style={{ position: 'absolute', inset: 0 }}>
        <g transform={`rotate(${t * 30})`} fill={cartao.raio}>
          {Array.from({ length: 12 }, (_, i) => (
            <path key={i} d="M0 0 L-62 -420 H62 Z" transform={`rotate(${i * 30})`} />
          ))}
        </g>
      </svg>
      {produto ? (
        <Produto nome={produto} vez={vez} fundo={cartao.fundo} caixa={{ x: w * 0.1, y: h * 0.03, w: w * 0.8 - 24, h: h * 0.57 }} />
      ) : (
        <svg viewBox="-100 -100 200 200" width={h * 0.3} height={h * 0.3} style={{ position: 'absolute', left: w / 2 - h * 0.15 - 12, top: h * 0.07, transform: `scale(${bater})` }}>
          <circle r={86} fill={COR.creme} stroke={COR.tinta} strokeWidth={10} />
          <path d="M-26 -44 L48 0 L-26 44 Z" fill={COR.tinta} />
        </svg>
      )}
      <Titular texto={texto} caixa={{ x: 14, y: h * (produto ? 0.62 : 0.4), w: w - 52, h: h * (produto ? 0.33 : 0.52) }} cores={cartao} em={em} />
    </div>
  );
}
