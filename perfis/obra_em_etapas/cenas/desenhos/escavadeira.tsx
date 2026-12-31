// Mini escavadeira: esteira, cabine e braço com caçamba que alcança o ponto pedido.
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

const LANCA = 128;
const BRACO = 108;

type Ponto = { x: number; y: number };

// Cotovelo de um braço de duas peças que liga a base ao alvo, sempre por cima.
function cotovelo(base: Ponto, alvo: Ponto): { meio: Ponto; ponta: Ponto } {
  const dx = alvo.x - base.x;
  const dy = alvo.y - base.y;
  const real = Math.hypot(dx, dy);
  const d = Math.min(LANCA + BRACO - 1, Math.max(Math.abs(LANCA - BRACO) + 1, real));
  const rumo = Math.atan2(dy, dx);
  const abre = Math.acos((LANCA ** 2 + d ** 2 - BRACO ** 2) / (2 * LANCA * d));
  const opcoes = [rumo - abre, rumo + abre].map((a) => ({ x: base.x + LANCA * Math.cos(a), y: base.y + LANCA * Math.sin(a) }));
  const meio = opcoes[0].y < opcoes[1].y ? opcoes[0] : opcoes[1];
  return { meio, ponta: { x: base.x + (dx / real) * d, y: base.y + (dy / real) * d } };
}

const Barra = ({ c, de, ate, grossura }: { c: Cores; de: Ponto; ate: Ponto; grossura: number }) => (
  <>
    <path d={`M${de.x} ${de.y} L${ate.x} ${ate.y}`} stroke={c.tinta} strokeWidth={grossura + 6} strokeLinecap="round" />
    <path d={`M${de.x} ${de.y} L${ate.x} ${ate.y}`} stroke={c.cor1} strokeWidth={grossura} strokeLinecap="round" />
  </>
);

type Props = { c: Cores; x: number; alvo: Ponto; carga?: boolean; anda?: number };

export function Escavadeira({ c, x, alvo, carga = false, anda = 0 }: Props) {
  const base = { x: x - 34, y: -74 };
  const { meio, ponta } = cotovelo(base, alvo);
  const giro = (Math.atan2(ponta.y - meio.y, ponta.x - meio.x) * 180) / Math.PI - 90;
  return (
    <g>
      <g transform={`translate(${x} 0)`}>
        <rect x={-82} y={-34} width={164} height={34} rx={17} fill={c.tinta} {...contorno(c)} />
        {[-60, -20, 20, 60].map((rx) => (
          <g key={rx} transform={`translate(${rx} -17) rotate(${anda})`}>
            <circle r={11} fill={c.aco} />
            <path d="M-8 0 H8 M0 -8 V8" stroke={c.tinta} strokeWidth={3} />
          </g>
        ))}
        <rect x={-52} y={-50} width={108} height={16} fill={c.cor1Escura} {...contorno(c)} />
        <path d="M-34 -50 V-112 Q-34 -124 -20 -124 H26 L40 -84 H70 Q80 -84 80 -74 V-50 Z" fill={c.cor1} {...contorno(c)} />
        <path d="M-24 -112 H19 L30 -82 H-24 Z" fill={c.vidroClaro} {...contorno(c, 2.5)} />
        <circle cx={2} cy={-97} r={8} fill={c.tinta} />
        <path d="M-12 -82 q2 -10 14 -10 q12 0 14 10 Z" fill={c.tinta} />
        <path d="M46 -66 H68 M46 -58 H68" stroke={c.tinta} strokeWidth={3} />
        <rect x={58} y={-100} width={6} height={16} fill={c.tinta} />
      </g>
      <Barra c={c} de={base} ate={meio} grossura={18} />
      <Barra c={c} de={meio} ate={ponta} grossura={13} />
      {[base, meio].map((pt, i) => <circle key={i} cx={pt.x} cy={pt.y} r={7} fill={c.concretoClaro} {...contorno(c)} />)}
      <g transform={`translate(${ponta.x} ${ponta.y}) rotate(${giro})`}>
        {carga ? <path d="M-24 6 Q-6 -16 24 6 Z" fill={c.terra} {...contorno(c, 2.5)} /> : null}
        <path d="M-26 2 H22 L16 30 L-6 34 L-30 22 L-22 18 Z" fill={c.concretoEscuro} {...contorno(c)} />
        <circle r={5} fill={c.concretoClaro} {...contorno(c, 2)} />
      </g>
    </g>
  );
}
