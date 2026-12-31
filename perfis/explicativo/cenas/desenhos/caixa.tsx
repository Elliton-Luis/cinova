// Caixa na esteira: as abas fecham, a fita passa e a etiqueta com o nome cola.
import { chegar, misto, suave } from '../comum/ritmo.ts';
import { Grupo, traco, type PropsDesenho } from './traco.tsx';

const ROLOS = [-228, -114, 0, 114, 228];

function Esteira({ c, t }: PropsDesenho) {
  const giro = suave(t, 0, 2.6) * 360;
  return (
    <g>
      <path d="M-216 -40 L-236 0 H-200 L-190 -40 Z M216 -40 L236 0 H200 L190 -40 Z" fill={c.neutroEscuro} {...traco(c)} />
      <rect x={-292} y={-86} width={584} height={60} rx={30} fill={c.escuro} {...traco(c)} />
      {ROLOS.map((x) => (
        <Grupo key={x} x={x} y={-56} giro={giro}>
          <circle r={19} fill={c.neutro} {...traco(c, 5)} />
          <path d="M-11 0 H11 M0 -11 V11" {...traco(c, 4)} />
        </Grupo>
      ))}
    </g>
  );
}

function Pequena({ c, x }: { c: PropsDesenho['c']; x: number }) {
  return (
    <Grupo x={x} y={-86}>
      <rect x={-48} y={-92} width={96} height={92} rx={6} fill={c.papelao} {...traco(c)} />
      <rect x={-12} y={-92} width={24} height={46} fill={c.cor1} {...traco(c, 5)} />
      <path d="M-30 -22 H8" {...traco(c, 5)} />
    </Grupo>
  );
}

export function Caixa({ c, t }: PropsDesenho) {
  const fecha = suave(t, 0.3, 1.1);
  const fita = suave(t, 1.15, 1.6);
  const cola = chegar(t, 1.7, 2.15);
  // A ponta de cada aba: em pé e para fora quando aberta, no meio quando fechada.
  const pontaX = misto(196, 0, fecha);
  const pontaY = misto(-404, -316, fecha);
  return (
    <g>
      <Pequena c={c} x={-226} />
      <Pequena c={c} x={226} />
      <path d="M-150 -316 L-118 -356 H118 L150 -316 Z" fill={c.escuro} {...traco(c)} />
      {[-1, 1].map((lado) => (
        <path key={lado} d={`M${150 * lado} -316 L${118 * lado} -356 L${pontaX * lado} ${misto(pontaY - 40, -356, fecha)} L${pontaX * lado} ${pontaY} Z`} fill={c.papelaoEscuro} {...traco(c)} />
      ))}
      <rect x={-150} y={-316} width={300} height={230} rx={8} fill={c.papelao} {...traco(c)} />
      {fita > 0 ? <path d={`M-24 -354 H24 V${misto(-354, -250, fita)} L12 ${misto(-354, -260, fita)} L0 ${misto(-354, -250, fita)} L-12 ${misto(-354, -260, fita)} L-24 ${misto(-354, -250, fita)} Z`} fill={c.cor1} {...traco(c, 5)} /> : null}
      <path d="M-128 -130 V-108 H-106 M128 -130 V-108 H106" fill="none" {...traco(c, 5)} />
      {cola > 0 ? (
        <Grupo y={misto(-260, -172, cola)} escala={misto(1.3, 1, cola)} giro={misto(-10, 0, cola)}>
          <rect x={-100} y={-50} width={200} height={100} rx={10} fill={c.branco} {...traco(c)} />
          <circle cx={-60} cy={-12} r={17} fill={c.cor2} {...traco(c, 5)} />
          <path d="M-86 32 C-84 0 -36 0 -34 32 Z" fill={c.cor2} {...traco(c, 5)} />
          <rect x={-14} y={-24} width={92} height={15} rx={7} fill={c.escuro} />
          <rect x={-14} y={6} width={66} height={13} rx={6} fill={c.neutroEscuro} />
        </Grupo>
      ) : null}
      <Esteira c={c} t={t} />
    </g>
  );
}
