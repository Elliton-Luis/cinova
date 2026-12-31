// Casa, carro e sacola.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { CARNE, GOMA, vaivem, type Peca } from './peca.ts';
import { CONTORNO } from './traco.tsx';

// A chaminé solta fumaça e a luz da janela pulsa.
export const Casa: Peca = ({ t }) => {
  const { COR } = usePaleta();
  return (
    <g>
      {[0, 1, 2].map((i) => {
        const fase = (t * 0.55 + i / 3) % 1;
        return <circle key={i} cx={468 + fase * 60} cy={150 - fase * 130} r={20 + fase * 30} fill={COR.branco} {...CONTORNO} strokeWidth={6} opacity={1 - fase * fase} />;
      })}
      <rect x={430} y={160} width={76} height={150} fill={CARNE} {...CONTORNO} />
      <rect x={120} y={300} width={420} height={280} fill={COR.creme} {...CONTORNO} />
      <path d="M60 318 L330 96 L600 318 z" fill={COR.vermelho} {...CONTORNO} />
      <rect x={170} y={370} width={130} height={120} fill={COR.amarelo} {...CONTORNO} />
      <path d="M235 370 v120 M170 430 h130" {...CONTORNO} fill="none" />
      <rect x={170} y={370} width={130} height={120} fill={COR.branco} opacity={vaivem(t, 1.3) * 0.45} />
      <path d="M370 580 v-184 q0 -26 26 -26 h72 q26 0 26 26 v184 z" fill={COR.verde} {...CONTORNO} />
      <circle cx={466} cy={480} r={11} fill={COR.amarelo} {...CONTORNO} strokeWidth={4} />
      <rect x={76} y={574} width={508} height={28} rx={12} fill={GOMA} {...CONTORNO} />
    </g>
  );
};

// Roda na pista: as rodas giram e a lataria balança.
export const Carro: Peca = ({ t }) => {
  const { COR } = usePaleta();
  return (
    <g>
      {[0, 1, 2].map((i) => (
        <path key={i} d={`M${-30 - ((t * 260 + i * 50) % 90)} ${330 + i * 66} h${80 - i * 10}`} stroke={COR.tinta} strokeWidth={16} strokeLinecap="round" />
      ))}
      <g transform={`translate(0 ${Math.sin(t * 11) * 6})`}>
        <path d="M70 470 v-92 q0 -34 40 -42 l60 -10 l78 -102 q14 -18 40 -18 h160 q28 0 44 20 l74 100 q60 10 60 60 v84 q0 20 -22 20 h-512 q-22 0 -22 -20 z" fill={COR.verde} {...CONTORNO} />
        <path d="M208 322 l60 -80 q6 -8 18 -8 h52 v88 z M366 234 h70 q14 0 22 10 l58 78 h-150 z" fill={COR.branco} {...CONTORNO} />
        <rect x={560} y={376} width={40} height={44} rx={12} fill={COR.amarelo} {...CONTORNO} />
        <rect x={72} y={376} width={30} height={44} rx={10} fill={COR.vermelho} {...CONTORNO} />
        <path d="M330 366 h52" {...CONTORNO} strokeWidth={14} />
      </g>
      {[190, 470].map((x) => (
        <g key={x} transform={`translate(${x} 490) rotate(${t * 420})`}>
          <circle r={82} fill={GOMA} {...CONTORNO} />
          <circle r={38} fill={COR.creme} {...CONTORNO} />
          <path d="M0 -36 V36 M-36 0 H36" {...CONTORNO} />
        </g>
      ))}
    </g>
  );
};

// A sacola balança e brilha.
export const Sacola: Peca = ({ t }) => {
  const { COR } = usePaleta();
  return (
    <g>
      {[[80, 190, 0], [580, 250, 0.4], [520, 80, 0.8]].map(([x, y, atraso]) => (
        <path key={x} d="M0 -42 Q6 -6 42 0 Q6 6 0 42 Q-6 6 -42 0 Q-6 -6 0 -42 Z" fill={COR.branco} {...CONTORNO} strokeWidth={6} transform={`translate(${x} ${y}) scale(${0.4 + vaivem(t + atraso, 1.2) * 0.8})`} />
      ))}
      <g transform={`rotate(${Math.sin(t * 3.4) * 5} 330 150)`}>
        <path d="M236 250 v-70 q0 -100 94 -100 t94 100 v70" fill="none" stroke={COR.tinta} strokeWidth={34} strokeLinecap="round" />
        <path d="M140 220 h380 l34 352 q2 22 -22 22 h-404 q-24 0 -22 -22 z" fill={COR.verde} {...CONTORNO} />
        <path d="M140 220 h380 l6 62 h-392 z" fill={COR.creme} {...CONTORNO} />
        <circle cx={330} cy={430} r={86} fill={COR.amarelo} {...CONTORNO} />
        <path d="M290 432 l28 28 l54 -58" fill="none" {...CONTORNO} strokeWidth={20} />
      </g>
    </g>
  );
};
