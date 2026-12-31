// Atendente com o pacote nas mãos: sorri, pisca e confirma.
import { chegar, pulso } from '../comum/ritmo.ts';
import { Certo, Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

function Rosto({ c, t }: PropsDesenho) {
  const aberto = 1 - 0.9 * pulso(t, 1.9, 2.15);
  return (
    <g>
      <rect x={-20} y={-332} width={40} height={40} fill={c.branco} {...traco(c)} />
      <circle cx={0} cy={-388} r={70} fill={c.branco} {...traco(c)} />
      <path d="M-72 -384 C-86 -452 -40 -478 6 -470 C58 -470 86 -438 72 -376 C56 -398 48 -418 44 -432 C16 -410 -26 -404 -60 -410 C-62 -398 -68 -390 -72 -384 Z" fill={c.escuro} {...traco(c)} />
      {[-26, 26].map((x) => (
        <ellipse key={x} cx={x} cy={-382} rx={7} ry={9 * aberto} fill={c.linha} />
      ))}
      <path d="M-28 -352 Q0 -326 28 -352" fill="none" {...traco(c)} />
      <circle cx={-44} cy={-356} r={10} fill={c.cor2Clara} />
      <circle cx={44} cy={-356} r={10} fill={c.cor2Clara} />
    </g>
  );
}

function Corpo({ c }: Pick<PropsDesenho, 'c'>) {
  return (
    <g>
      <path d="M-74 -160 L-66 -18 H-16 L0 -112 L16 -18 H66 L74 -160 Z" fill={c.escuro} {...traco(c)} />
      {[-1, 1].map((l) => (
        <path key={l} d={`M${14 * l} -18 H${66 * l} C${90 * l} -18 ${96 * l} 0 ${88 * l} 0 H${14 * l} Z`} fill={c.cor2} {...traco(c)} />
      ))}
      <path d="M-98 -150 V-238 C-98 -284 -66 -306 -30 -306 H30 C66 -306 98 -284 98 -238 V-150 Z" fill={c.cor1} {...traco(c)} />
      <path d="M-30 -306 L0 -274 L30 -306" fill={c.branco} {...traco(c)} />
    </g>
  );
}

// O que ela segura, entre as duas mãos.
function NasMaos({ c, tema }: { c: PropsDesenho['c']; tema: NonNullable<PropsDesenho['tema']> }) {
  if (tema === 'entrega') {
    return (
      <g>
        <rect x={-74} y={-232} width={148} height={108} rx={10} fill={c.papelao} {...traco(c)} />
        <rect x={-16} y={-232} width={32} height={46} fill={c.cor2} {...traco(c, 5)} />
      </g>
    );
  }
  if (tema === 'saude') {
    return (
      <g>
        <rect x={-30} y={-258} width={60} height={28} rx={8} fill={c.cor2} {...traco(c, 5)} />
        <rect x={-64} y={-244} width={128} height={120} rx={14} fill={c.branco} {...traco(c)} />
        <path d="M-10 -210 H10 V-196 H24 V-176 H10 V-162 H-10 V-176 H-24 V-196 H-10 Z" fill={c.cor2} {...traco(c, 5)} />
      </g>
    );
  }
  if (tema === 'documento') {
    return (
      <g>
        <rect x={-52} y={-254} width={104} height={90} rx={6} fill={c.branco} {...traco(c)} />
        <path d="M-32 -232 H32" {...traco(c, 5)} />
        <path d="M-72 -222 H-22 L-8 -206 H72 V-124 H-72 Z" fill={c.cor2} {...traco(c)} />
      </g>
    );
  }
  return (
    <g>
      <rect x={-72} y={-236} width={144} height={108} rx={16} fill={c.escuro} {...traco(c)} />
      <rect x={-58} y={-222} width={116} height={80} rx={6} fill={c.cor1Clara} />
      <path d="M-20 -182 L-6 -168 L22 -198" fill="none" {...traco(c, 8)} />
    </g>
  );
}

export function Pessoa({ c, t, tema = 'entrega' }: PropsDesenho) {
  const pulo = pulso(t, 0.4, 0.95) * 18;
  return (
    <g>
      <Planta c={c} x={-232} escala={1.1} />
      <Planta c={c} x={232} escala={1.1} />
      <Grupo y={-pulo}>
        <Corpo c={c} />
        <Rosto c={c} t={t} />
        <NasMaos c={c} tema={tema} />
        {[-1, 1].map((l) => (
          <g key={l}>
            <path d={`M${80 * l} -268 C${120 * l} -238 ${124 * l} -168 ${70 * l} -156`} fill="none" stroke={c.linha} strokeWidth={46} strokeLinecap="round" />
            <path d={`M${80 * l} -268 C${120 * l} -238 ${124 * l} -168 ${70 * l} -156`} fill="none" stroke={c.cor1} strokeWidth={34} strokeLinecap="round" />
            <circle cx={66 * l} cy={-156} r={21} fill={c.branco} {...traco(c)} />
          </g>
        ))}
      </Grupo>
      <Certo c={c} x={150} y={-416} r={38} escala={chegar(t, 1.4, 1.8)} />
    </g>
  );
}
