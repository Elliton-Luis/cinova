// Haltere, tesoura e martelo: o serviço em movimento.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { GOMA, MASSA, vaivem, type Peca } from './peca.ts';
import { CONTORNO } from './traco.tsx';

// Sobe e desce, como numa repetição.
export const Haltere: Peca = ({ t, escuro }) => {
  const { COR } = usePaleta();
  const sobe = vaivem(t, 1.2);
  return (
    <g>
      {escuro ? null : <ellipse cx={330} cy={574} rx={250 - sobe * 70} ry={22} fill={COR.tinta} opacity={0.28} />}
      <g transform={`translate(330 ${430 - sobe * 170}) rotate(${Math.sin(t * 5.2) * 3})`}>
        <rect x={-300} y={-24} width={600} height={48} rx={20} fill={COR.creme} {...CONTORNO} />
        {[-1, 1].map((l) => (
          <g key={l} transform={`scale(${l} 1)`}>
            <rect x={120} y={-148} width={76} height={296} rx={26} fill={GOMA} {...CONTORNO} />
            <rect x={196} y={-112} width={60} height={224} rx={22} fill={COR.verde} {...CONTORNO} />
            <rect x={256} y={-46} width={34} height={92} rx={12} fill={GOMA} {...CONTORNO} />
            <path d="M140 -116 v120" stroke={COR.creme} strokeWidth={10} strokeLinecap="round" opacity={0.5} />
          </g>
        ))}
      </g>
    </g>
  );
};

// Abre e corta.
export const Tesoura: Peca = ({ t }) => {
  const { COR } = usePaleta();
  const abre = 2 + vaivem(t, 0.9) * 18;
  return (
    <g transform="translate(330 300)">
      {[-1, 1].map((l) => (
        <g key={l} transform={`scale(${l} 1) rotate(${abre})`}>
          <path d="M-30 -10 L34 -290 q26 22 20 70 L26 40 z" fill={COR.creme} {...CONTORNO} />
          <path d="M-30 -10 L26 40 L-52 190 L-100 160 z" fill={COR.tinta} {...CONTORNO} />
          <circle cx={-118} cy={208} r={66} fill="none" stroke={COR.tinta} strokeWidth={60} />
          <circle cx={-118} cy={208} r={66} fill="none" stroke={COR.verde} strokeWidth={36} />
        </g>
      ))}
      <circle r={26} fill={COR.amarelo} {...CONTORNO} />
    </g>
  );
};

// O martelo bate no prego.
export const Ferramenta: Peca = ({ t }) => {
  const { COR } = usePaleta();
  const fase = (t % 0.9) / 0.9;
  // Levanta devagar e desce rápido.
  const alto = fase < 0.75 ? Math.sin((fase / 0.75) * (Math.PI / 2)) : 1 - ((fase - 0.75) / 0.25) ** 2;
  const bateu = fase < 0.18;
  return (
    <g>
      <rect x={70} y={500} width={520} height={84} rx={14} fill={MASSA} {...CONTORNO} />
      <path d="M120 530 h180 M360 556 h170" {...CONTORNO} strokeWidth={5} />
      <path d="M200 500 v-86" {...CONTORNO} strokeWidth={26} />
      <rect x={170} y={392} width={60} height={24} rx={8} fill={COR.creme} {...CONTORNO} />
      {bateu
        ? [200, 250, 290, 340].map((a) => <path key={a} d={`M${200 + Math.cos((a * Math.PI) / 180) * 62} ${390 + Math.sin((a * Math.PI) / 180) * 62} L${200 + Math.cos((a * Math.PI) / 180) * 108} ${390 + Math.sin((a * Math.PI) / 180) * 108}`} {...CONTORNO} strokeWidth={14} />)
        : null}
      <g transform={`translate(560 360) rotate(${alto * 42})`}>
        <rect x={-330} y={-30} width={350} height={60} rx={26} fill={COR.vermelho} {...CONTORNO} />
        <path d="M-432 -92 h104 q18 0 18 18 v88 q0 18 -18 18 h-20 v0 q-10 -18 -32 -18 t-32 18 q-28 0 -28 -18 v-88 q8 -18 36 -18 z" fill={COR.creme} {...CONTORNO} />
      </g>
    </g>
  );
};
