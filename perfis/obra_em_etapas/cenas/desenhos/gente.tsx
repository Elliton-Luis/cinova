// A vida de volta na rua pronta: uma pessoa na calçada e um carro que passa.
import type { Cores } from '../comum/cores.ts';
import { trecho } from '../comum/ritmo.ts';
import { contorno } from './traco.ts';

const PELE = '#C9906B';
const CAMISA = '#B5523F';
const CALCA = '#3F5670';
const LATARIA = '#C2483A';

export function Pessoa({ c, x, q, passo }: { c: Cores; x: number; q: number; passo: number }) {
  if (q <= 0) return null;
  const abre = Math.sin(passo / 9) * 10;
  return (
    <g transform={`translate(${x} -20)`} opacity={q}>
      <path d={`M-4 -42 L${-9 - abre} 0 M4 -42 L${9 + abre} 0`} stroke={c.tinta} strokeWidth={14} strokeLinecap="round" />
      <path d={`M-4 -42 L${-9 - abre} 0 M4 -42 L${9 + abre} 0`} stroke={CALCA} strokeWidth={9} strokeLinecap="round" />
      <rect x={-16} y={-90} width={32} height={52} rx={11} fill={CAMISA} {...contorno(c)} />
      <circle cx={0} cy={-106} r={15} fill={PELE} {...contorno(c)} />
    </g>
  );
}

// Visto de lado, com a frente à direita.
export function CarroDeLado({ c, x, luz }: { c: Cores; x: number; luz: number }) {
  return (
    <g transform={`translate(${x} -2)`}>
      <path d="M-78 -18 V-44 Q-76 -54 -62 -54 L-40 -54 L-22 -82 H30 L54 -54 L74 -50 Q84 -46 84 -34 V-18 Z" fill={LATARIA} {...contorno(c)} />
      <path d="M-30 -54 L-17 -74 H2 V-54 Z M12 -54 V-74 H26 L42 -54 Z" fill={c.vidroClaro} {...contorno(c, 2.5)} />
      <rect x={72} y={-42} width={12} height={10} fill={trecho(luz, 0, 0.5) > 0.5 ? c.luz : c.papel} {...contorno(c, 2)} />
      {[-46, 50].map((r) => (
        <g key={r} transform={`translate(${r} -17) rotate(${x * 3})`}>
          <circle r={17} fill={c.tinta} {...contorno(c)} />
          <path d="M-8 0 H8 M0 -8 V8" stroke={c.concreto} strokeWidth={3.5} />
        </g>
      ))}
    </g>
  );
}
