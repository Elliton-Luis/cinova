// Balão de aviso com o sino que toca; as respostas saltam dos lados.
import { chegar, limitar } from '../comum/ritmo.ts';
import { Certo, Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

const BALAO = 'M-176 -440 H176 C206 -440 222 -424 222 -394 V-176 C222 -146 206 -130 176 -130 H44 L0 -62 L-44 -130 H-176 C-206 -130 -222 -146 -222 -176 V-394 C-222 -424 -206 -440 -176 -440 Z';

function Sino({ c, t }: PropsDesenho) {
  // Balança e para na posição do começo.
  const forca = 1 - limitar((t - 0.4) / 1.6);
  const giro = t > 0.4 && t < 2 ? Math.sin((t - 0.4) * 16) * 16 * forca : 0;
  return (
    <Grupo y={-392} giro={giro}>
      <circle cx={0} cy={6} r={14} fill={c.neutroEscuro} {...traco(c)} />
      <path d="M-92 148 C-58 118 -88 14 0 14 C88 14 58 118 92 148 Z" fill={c.cor2} {...traco(c)} />
      <path d="M-28 154 C-24 190 24 190 28 154" fill={c.cor2Escura} {...traco(c)} />
      <path d="M-48 70 C-46 48 -30 38 -20 36" fill="none" {...traco(c, 8)} />
    </Grupo>
  );
}

function Resposta({ c, x, y, escala }: { c: PropsDesenho['c']; x: number; y: number; escala: number }) {
  return (
    <Grupo x={x} y={y} escala={escala}>
      <rect x={-52} y={-34} width={104} height={68} rx={26} fill={c.cor1} {...traco(c)} />
      <path d="M-24 0 H24" stroke={c.branco} strokeWidth={12} strokeLinecap="round" />
    </Grupo>
  );
}

export function Mensagem({ c, t }: PropsDesenho) {
  return (
    <g>
      <path d={BALAO} fill={c.branco} {...traco(c)} />
      <Sino c={c} t={t} />
      {t > 0.4 && t < 1.8 ? <path d="M-138 -340 L-164 -356 M-140 -296 H-172 M138 -340 L164 -356 M140 -296 H172" {...traco(c, 9)} /> : null}
      <Resposta c={c} x={-252} y={-226} escala={t <= 0 ? 1 : chegar(t, 0.9, 1.3)} />
      <Resposta c={c} x={252} y={-300} escala={t <= 0 ? 1 : chegar(t, 1.2, 1.6)} />
      <Planta c={c} x={-176} escala={0.66} />
      <Planta c={c} x={176} escala={0.66} />
      <Certo c={c} x={218} y={-436} r={40} escala={chegar(t, 1.7, 2.1)} />
    </g>
  );
}
