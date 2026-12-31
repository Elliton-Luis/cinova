// Calendário: os dias se preenchem e o dia marcado ganha um círculo.
import { chegar, pulso, suave } from '../comum/ritmo.ts';
import { Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

const DIAS = Array.from({ length: 20 }, (_, i) => ({ x: -152 + (i % 5) * 76, y: -282 + Math.floor(i / 5) * 66, i }));
const MARCADO = 12;

function Relogio({ c, t }: PropsDesenho) {
  return (
    <Grupo x={206} y={-418}>
      <circle r={62} fill={c.cor2} {...traco(c)} />
      <circle r={44} fill={c.branco} {...traco(c, 5)} />
      <path d="M0 0 V-30" transform={`rotate(${suave(t, 0.2, 2.2) * 360})`} {...traco(c, 8)} />
      <path d="M0 0 H22" {...traco(c, 8)} />
    </Grupo>
  );
}

export function Calendario({ c, t }: PropsDesenho) {
  const circulo = suave(t, 1.3, 1.85);
  return (
    <g>
      <rect x={-222} y={-428} width={444} height={428} rx={30} fill={c.branco} {...traco(c)} />
      <path d="M-222 -332 V-398 C-222 -418 -212 -428 -192 -428 H192 C212 -428 222 -418 222 -398 V-332 Z" fill={c.cor1} {...traco(c)} />
      <rect x={-72} y={-388} width={144} height={18} rx={9} fill={c.branco} />
      {[-128, 128].map((x) => (
        <rect key={x} x={x - 14} y={-458} width={28} height={62} rx={14} fill={c.neutroEscuro} {...traco(c)} />
      ))}
      {DIAS.map(({ x, y, i }) => {
        const cheio = i < MARCADO ? chegar(t, 0.15 + i * 0.07, 0.3 + i * 0.07) : 0;
        const marcado = i === MARCADO;
        return (
          <g key={i} transform={`translate(${x} ${y}) scale(${1 + 0.18 * pulso(t, 0.15 + i * 0.07, 0.45 + i * 0.07) * (i < MARCADO ? 1 : 0)})`}>
            <rect x={-26} y={-22} width={52} height={44} rx={10} fill={marcado ? c.cor2 : cheio > 0.5 ? c.cor1Clara : c.neutro} {...traco(c, 4)} />
            {cheio > 0.5 ? <path d="M-10 0 L-2 8 L12 -8" fill="none" {...traco(c, 5)} /> : null}
          </g>
        );
      })}
      {circulo > 0 ? (
        <ellipse cx={DIAS[MARCADO].x} cy={DIAS[MARCADO].y} rx={50} ry={44} fill="none" stroke={c.cor2 === c.fundo ? c.linha : c.cor2Escura} strokeWidth={11} strokeLinecap="round" pathLength={1} strokeDasharray={`${circulo} 2`} transform={`rotate(-100 ${DIAS[MARCADO].x} ${DIAS[MARCADO].y})`} />
      ) : null}
      <Relogio c={c} t={t} />
      <Planta c={c} x={-278} />
      <Planta c={c} x={278} />
    </g>
  );
}
