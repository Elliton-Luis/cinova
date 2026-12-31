// Andaime tubular com pranchas e escada, dos dois lados da obra.
import type { Cores } from '../comum/cores.ts';

export function Andaime({ c, x, altura, q }: { c: Cores; x: number; altura: number; q: number }) {
  if (q <= 0) return null;
  const andares = 3;
  const passo = altura / andares;
  return (
    <g transform={`scale(1 ${q})`}>
      {[-x, x].map((cx) => (
        <g key={cx} transform={`translate(${cx} 0)`}>
          {Array.from({ length: andares }, (_, i) => (
            <g key={i}>
              <path d={`M-22 ${-i * passo} V${-(i + 1) * passo} M22 ${-i * passo} V${-(i + 1) * passo} M-22 ${-i * passo} L22 ${-(i + 1) * passo} M22 ${-i * passo} L-22 ${-(i + 1) * passo}`} stroke={c.concretoEscuro} strokeWidth={4} />
              <rect x={-30} y={-(i + 1) * passo - 6} width={60} height={8} fill={c.madeira} stroke={c.tinta} strokeWidth={2} />
            </g>
          ))}
          <path d={`M-26 ${-altura - 34} V${-altura} M26 ${-altura - 34} V${-altura} M-26 ${-altura - 30} H26`} stroke={c.cor1} strokeWidth={4} />
        </g>
      ))}
    </g>
  );
}
