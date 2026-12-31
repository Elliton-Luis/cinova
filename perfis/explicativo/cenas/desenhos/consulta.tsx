// Mesa de atendimento com o estetoscópio: o coração bate e a consulta é confirmada.
import { chegar, limitar, pulso, suave } from '../comum/ritmo.ts';
import { Certo, Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

const HASTES = 'M-96 -438 C-132 -350 -84 -296 0 -290 C84 -296 132 -350 96 -438';
const TUBO = 'M0 -290 C0 -196 60 -168 112 -178 C160 -188 170 -232 152 -262';

function Estetoscopio({ c, t }: PropsDesenho) {
  const batida = 1 + 0.14 * (pulso(t, 0.5, 0.85) + pulso(t, 1.0, 1.35));
  const onda = limitar((t - 0.55) / 0.8);
  return (
    <g fill="none" strokeLinecap="round">
      <path d={HASTES} stroke={c.linha} strokeWidth={30} />
      <path d={HASTES} stroke={c.neutroEscuro} strokeWidth={18} />
      {[-1, 1].map((l) => (
        <ellipse key={l} cx={96 * l} cy={-446} rx={18} ry={23} fill={c.escuro} {...traco(c)} />
      ))}
      <path d={TUBO} stroke={c.linha} strokeWidth={38} />
      <path d={TUBO} stroke={c.cor1} strokeWidth={26} />
      {onda > 0 && onda < 1 ? <circle cx={150} cy={-290} r={50 + 50 * onda} stroke={c.cor2} strokeWidth={10 * (1 - onda)} /> : null}
      <Grupo x={150} y={-290} escala={batida}>
        <circle r={50} fill={c.cor2} {...traco(c)} />
        <circle r={27} fill={c.branco} {...traco(c)} />
      </Grupo>
    </g>
  );
}

function Mesa({ c }: Pick<PropsDesenho, 'c'>) {
  return (
    <g>
      <path d="M-206 -120 L-222 0 H-190 L-176 -120 Z M206 -120 L222 0 H190 L176 -120 Z" fill={c.neutroEscuro} {...traco(c)} />
      <rect x={-262} y={-150} width={524} height={38} rx={14} fill={c.papelao} {...traco(c)} />
      <rect x={-92} y={-112} width={184} height={54} rx={10} fill={c.branco} {...traco(c)} />
      <path d="M-24 -86 H24" {...traco(c)} />
    </g>
  );
}

export function Consulta({ c, t }: PropsDesenho) {
  return (
    <g>
      <Mesa c={c} />
      <Grupo x={-176} y={-150}>
        <rect x={-46} y={-96} width={92} height={96} rx={12} fill={c.cor1} {...traco(c)} />
        <path d="M-10 -74 H10 V-58 H26 V-38 H10 V-22 H-10 V-38 H-26 V-58 H-10 Z" fill={c.branco} {...traco(c, 5)} />
      </Grupo>
      <Grupo y={-8 * pulso(suave(t, 0.2, 0.9), 0, 1)}>
        <Estetoscopio c={c} t={t} />
      </Grupo>
      <Planta c={c} x={-292} escala={0.8} />
      <Planta c={c} x={292} escala={0.8} />
      <Certo c={c} x={214} y={-420} r={36} escala={chegar(t, 1.4, 1.8)} />
    </g>
  );
}
