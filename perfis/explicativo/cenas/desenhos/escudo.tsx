// Escudo de proteção: a marca de conferido se desenha e uma onda sai dele.
import { limitar, pulso, suave } from '../comum/ritmo.ts';
import { Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

const FORA = 'M0 -476 C62 -434 128 -418 190 -416 V-262 C190 -154 112 -82 0 -40 C-112 -82 -190 -154 -190 -262 V-416 C-128 -418 -62 -434 0 -476 Z';
const DENTRO = 'M0 -430 C46 -402 96 -386 148 -382 V-264 C148 -180 88 -120 0 -84 C-88 -120 -148 -180 -148 -264 V-382 C-96 -386 -46 -402 0 -430 Z';

export function Escudo({ c, t }: PropsDesenho) {
  const marca = t <= 0 ? 1 : suave(t, 0.4, 1.1);
  const onda = limitar((t - 1.2) / 0.9);
  return (
    <g>
      <rect x={-120} y={-30} width={240} height={30} rx={12} fill={c.neutroEscuro} {...traco(c)} />
      {onda > 0 && onda < 1 ? <circle cx={0} cy={-260} r={200 + 90 * onda} fill="none" stroke={c.cor2} strokeWidth={12 * (1 - onda)} /> : null}
      <Grupo y={-260} escala={1 + 0.05 * pulso(t, 1.1, 1.6)}>
        <Grupo y={260}>
          <path d={FORA} fill={c.cor1} {...traco(c)} />
          <path d={DENTRO} fill={c.cor1Clara} {...traco(c)} />
          <circle cx={0} cy={-264} r={86} fill={c.branco} {...traco(c)} />
          <path d="M-40 -262 L-10 -232 L46 -296" fill="none" stroke={c.cor2} strokeWidth={26} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="130" strokeDashoffset={130 * (1 - marca)} />
        </Grupo>
      </Grupo>
      <Planta c={c} x={-236} />
      <Planta c={c} x={236} />
    </g>
  );
}
