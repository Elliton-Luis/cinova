// Rolo compactador visto de lado.
import type { Cores } from '../comum/cores.ts';
import { Roda } from './caminhao.tsx';
import { contorno } from './traco.ts';

export function Rolo({ c, x, chao }: { c: Cores; x: number; chao: number }) {
  return (
    <g transform={`translate(${x} ${chao})`}>
      <path d="M-78 -46 H20 V-104 H62 L76 -46 H84 V-30 H-78 Z" fill={c.cor1} {...contorno(c)} />
      <path d="M28 -96 H58 L66 -62 H28 Z" fill={c.vidroClaro} {...contorno(c, 2.5)} />
      <rect x={-62} y={-60} width={60} height={14} fill={c.cor1Escura} {...contorno(c)} />
      <Roda c={c} x={-46} giro={x * 1.6} r={36} />
      <Roda c={c} x={50} giro={x * 1.9} r={30} />
    </g>
  );
}
