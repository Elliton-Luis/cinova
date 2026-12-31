// Mão com o indicador estendido. O ponto (x, y) é a ponta do dedo.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { CONTORNO } from './traco.tsx';

export function Mao({ x, y, escala = 1 }: { x: number; y: number; escala?: number }) {
  const { COR } = usePaleta();
  return (
    <svg width={260} height={340} viewBox="-70 -16 260 340" style={{ position: 'absolute', left: x - 70, top: y - 16, overflow: 'visible', transform: `scale(${escala}) rotate(-24deg)`, transformOrigin: '70px 16px' }}>
      <path
        d="M-26 24 q0 -28 26 -28 t26 28 v96 q10 -20 30 -15 q18 5 18 24 q12 -16 30 -9 q17 7 16 26 q14 -10 28 -1 q13 9 11 30 l-8 62 q-7 45 -34 62 h-96 q-22 -16 -42 -52 l-42 -68 q-8 -20 8 -28 q18 -8 32 12 l23 27 z"
        fill="#C9835A"
        {...CONTORNO}
      />
      <path d="M26 122 v40 M74 134 v34 M120 152 v30" {...CONTORNO} fill="none" strokeWidth={6} />
      <path d="M-14 12 q14 -12 28 0 v24 q-14 8 -28 0 z" fill="#E9B592" stroke={COR.tinta} strokeWidth={4} />
      <rect x={6} y={250} width={130} height={90} fill={COR.verde} {...CONTORNO} />
    </svg>
  );
}
