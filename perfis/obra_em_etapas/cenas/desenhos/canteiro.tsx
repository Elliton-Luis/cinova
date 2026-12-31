// O lote antes da obra, o gabarito da medição e os montes de terra tirada das covas.
import { random } from 'remotion';
import type { Cores } from '../comum/cores.ts';
import { Arbusto } from './paisagem.tsx';
import { contorno } from './traco.ts';

const tufo = (x: number, h: number) => `M${x - 12} 0 q2 ${-h * 0.7} -6 ${-h} q12 ${h * 0.3} 14 ${h * 0.55} q0 ${-h * 0.7} 6 ${-h * 0.95} q4 ${h * 0.45} 2 ${h * 0.7} q4 ${-h * 0.4} 14 ${-h * 0.6} q-6 ${h * 0.5} -6 ${h * 0.9} Z`;

export function Grama({ c, de, ate, chave, altura = 18 }: { c: Cores; de: number; ate: number; chave: string; altura?: number }) {
  const n = Math.max(0, Math.floor((ate - de) / 34));
  return (
    <g>
      {Array.from({ length: n }, (_, i) => (
        <path key={i} d={tufo(de + 17 + i * 34 + random(`${chave}${i}`) * 8, altura * (0.6 + random(`${chave}h${i}`) * 0.7))} fill={i % 2 ? c.folha : c.folhaClara} {...contorno(c, 2)} />
      ))}
    </g>
  );
}

const PEDRA = 'M-24 0 L-18 -18 L-2 -24 L18 -16 L26 0 Z';

// Mato, pedras e entulho. `limpo` de 0 a 1 tira tudo, das bordas para o meio.
export function Mato({ c, limpo }: { c: Cores; limpo: number }) {
  const some = (i: number) => Math.max(0, 1 - Math.max(0, limpo * 2.2 - i * 0.12));
  return (
    <g>
      <path d="M-396 0 H396 V13 H-396 Z" fill={c.folhaEscura} opacity={1 - limpo} />
      <path d={Array.from({ length: 22 }, (_, i) => `M${-380 + i * 36} 12 q${i % 2 ? 7 : -7} 12 ${i % 3 ? 2 : -3} ${18 + (i % 4) * 5}`).join(' ')} fill="none" stroke={c.tinta} strokeWidth={2.5} opacity={0.6 * (1 - limpo)} />
      {[[-326, 1.3], [-28, 0.9], [352, 1.1]].map(([x, s], i) => <Arbusto key={x} c={c} x={x} s={s * some(i + 3)} />)}
      <g transform={`scale(1 ${some(6)})`}><Grama c={c} de={-400} ate={400} chave="mato" altura={46} /></g>
      {some(1) > 0 ? <path transform={`translate(-190 0) scale(${some(1)})`} d="M-120 0 C-80 -16 -54 -62 -8 -66 C34 -68 62 -20 118 0 Z" fill={c.terra} {...contorno(c)} /> : null}
      {some(3) > 0 ? <path transform={`translate(170 0) scale(${some(3)})`} d="M-90 0 C-58 -10 -40 -44 0 -46 C38 -44 52 -12 92 0 Z" fill={c.terraEscura} {...contorno(c)} /> : null}
      {[[-330, 1.1], [-70, 0.8], [60, 1.3], [300, 0.9], [352, 0.6]].map(([x, s], i) => (
        <path key={i} transform={`translate(${x} 0) scale(${s * some(i)})`} d={PEDRA} fill={c.concretoEscuro} {...contorno(c)} />
      ))}
      <path transform={`translate(262 0) scale(${some(2)})`} d="M-34 0 L6 -40 L14 -34 L-24 2 Z M-6 -2 L40 -16 L44 -6 L-2 6 Z" fill={c.madeira} {...contorno(c)} />
    </g>
  );
}

// Estacas, tábuas e a linha que marca onde cavar.
export function Gabarito({ c, q, meia = 372 }: { c: Cores; q: number; meia?: number }) {
  if (q <= 0) return null;
  return (
    <g>
      {[-meia, meia].map((x) => (
        <g key={x} transform={`translate(${x} 0) scale(1 ${Math.min(1, q * 2)})`}>
          <rect x={-18} y={-52} width={7} height={52} fill={c.madeira} {...contorno(c, 2.5)} />
          <rect x={11} y={-52} width={7} height={52} fill={c.madeira} {...contorno(c, 2.5)} />
          <rect x={-24} y={-60} width={48} height={11} fill={c.madeira} {...contorno(c, 2.5)} />
        </g>
      ))}
      <path d={`M${-meia} -62 H${-meia + meia * 2 * Math.max(0, q * 2 - 1)}`} stroke={c.cor1} strokeWidth={3} strokeDasharray="14 8" />
    </g>
  );
}

export function Monte({ c, x, s }: { c: Cores; x: number; s: number }) {
  if (s <= 0.02) return null;
  return (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <path d="M-78 0 C-50 -12 -26 -66 2 -70 C30 -66 50 -14 80 0 Z" fill={c.terra} {...contorno(c, 3 / s)} />
      {[[-26, -16], [4, -40], [24, -18], [-4, -10], [38, -8]].map(([px, py], i) => <circle key={i} cx={px} cy={py} r={4} fill={c.terraEscura} />)}
    </g>
  );
}
