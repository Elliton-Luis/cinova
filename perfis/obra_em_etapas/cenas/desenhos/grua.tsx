// Grua de torre: mastro treliçado, lança com carro e gancho. `erguida` de 0 a 1 monta e desmonta.
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

const TOPO = -398;

export function Grua({ c, x, gancho, erguida }: { c: Cores; x: number; gancho: { x: number; y: number }; erguida: number }) {
  if (erguida <= 0) return null;
  const carro = Math.min(x - 40, gancho.x);
  const treli = Array.from({ length: 12 }, (_, i) => `M-14 ${-i * 32} L14 ${-(i + 1) * 32} M14 ${-i * 32} L-14 ${-(i + 1) * 32}`).join(' ');
  return (
    <g transform={`translate(0 ${(1 - erguida) * -TOPO})`}>
      <g transform={`translate(${x} 0)`}>
        <path d={treli} stroke={c.cor1Escura} strokeWidth={3.5} />
        <path d={`M-14 0 V${TOPO} M14 0 V${TOPO}`} stroke={c.cor1} strokeWidth={7} />
        <rect x={-38} y={-16} width={76} height={16} fill={c.concretoEscuro} {...contorno(c)} />
        <rect x={-20} y={TOPO - 4} width={40} height={34} fill={c.cor1} {...contorno(c)} />
        <rect x={-14} y={TOPO + 2} width={16} height={16} fill={c.vidroClaro} {...contorno(c, 2)} />
      </g>
      <path d={`M${-x + 60} ${TOPO} H${x + 90} M${-x + 60} ${TOPO} L${x} ${TOPO - 36} L${x + 90} ${TOPO}`} fill="none" stroke={c.cor1} strokeWidth={6} />
      <rect x={x + 54} y={TOPO} width={40} height={28} fill={c.concretoEscuro} {...contorno(c)} />
      <rect x={carro - 16} y={TOPO} width={32} height={12} fill={c.tinta} />
      <path d={`M${carro} ${TOPO + 12} L${gancho.x} ${gancho.y}`} stroke={c.papel} strokeWidth={3} />
      <path d={`M${gancho.x} ${gancho.y - 4} v10 a7 7 0 1 1 -9 6`} fill="none" stroke={c.cor1} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}
