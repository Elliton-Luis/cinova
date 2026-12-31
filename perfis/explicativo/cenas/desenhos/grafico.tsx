// Painel com barras que crescem e a seta que sobe.
import { chegar, misto, suave } from '../comum/ritmo.ts';
import { Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

const BARRAS = [
  { x: -156, h: 100 },
  { x: -60, h: 150 },
  { x: 36, h: 204 },
  { x: 132, h: 268 },
];
const BASE = -96;

export function Grafico({ c, t }: PropsDesenho) {
  const seta = suave(t, 1.0, 1.8);
  return (
    <g>
      <path d="M-40 -54 L-72 0 H-40 L-18 -54 Z M40 -54 L72 0 H40 L18 -54 Z" fill={c.neutroEscuro} {...traco(c)} />
      <rect x={-232} y={-462} width={464} height={412} rx={30} fill={c.branco} {...traco(c)} />
      {BARRAS.map(({ x, h }, i) => {
        const alto = h * misto(0.22, 1, suave(t, 0.15 + i * 0.22, 0.8 + i * 0.22));
        return <rect key={x} x={x} y={BASE - alto} width={66} height={alto} rx={10} fill={i === 3 ? c.cor2 : c.cor1} {...traco(c)} />;
      })}
      <path d={`M-200 ${BASE} H200`} {...traco(c)} />
      {seta > 0 ? (
        <g>
          <path d="M-156 -262 L-52 -316 L14 -296 L128 -402" fill="none" stroke={c.cor2Escura} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" pathLength={1} strokeDasharray={`${seta} 2`} />
          <Grupo x={140} y={-414} escala={chegar(t, 1.65, 1.95)}>
            <path d="M22 -20 L10 34 L-30 -8 Z" fill={c.cor2} {...traco(c)} />
          </Grupo>
        </g>
      ) : null}
      <Planta c={c} x={-278} />
      <Planta c={c} x={278} />
    </g>
  );
}
