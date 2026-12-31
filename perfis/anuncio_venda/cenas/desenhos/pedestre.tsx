// A vitrine na calçada e a pessoa que passa sem olhar.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { useQuadro } from '../comum/quadro.ts';
import { CONTORNO } from './traco.tsx';

function Toldo() {
  const { COR } = usePaleta();
  return (
    <g {...CONTORNO}>
      {Array.from({ length: 8 }, (_, i) => (
        <path key={i} d={`M${130 + i * 80} 165 h80 v55 q-40 40 -80 0 z`} fill={i % 2 ? COR.creme : COR.tinta} />
      ))}
    </g>
  );
}

function Loja() {
  const { COR } = usePaleta();
  return (
    <g {...CONTORNO}>
      <rect x={150} y={60} width={600} height={500} fill={COR.creme} />
      <rect x={180} y={90} width={540} height={70} fill={COR.tinta} />
      {[-2, -1, 0, 1, 2].map((i) => (
        <circle key={i} cx={450 + i * 56} cy={125} r={14} fill={i % 2 ? COR.creme : COR.amarelo} strokeWidth={0} />
      ))}
      <rect x={200} y={250} width={330} height={250} fill={COR.amarelo} />
      <path d="M215 270 L300 270 L215 390 Z" fill={COR.branco} strokeWidth={0} />
      {/* bolo na vitrine */}
      <rect x={285} y={390} width={160} height={70} fill={COR.vermelho} />
      <path d="M285 390 q20 34 40 0 q20 34 40 0 q20 34 40 0 q20 34 40 0 v-22 h-160 z" fill={COR.branco} />
      <path d="M365 366 v-40" />
      <path d="M365 290 q18 22 0 36 q-18 -14 0 -36" fill={COR.amarelo} strokeWidth={6} />
      <path d="M250 460 h230 M365 460 v40" />
      <rect x={560} y={250} width={150} height={310} fill={COR.verde} />
      <rect x={585} y={280} width={100} height={130} fill={COR.creme} />
      <circle cx={580} cy={430} r={9} fill={COR.amarelo} />
      <Toldo />
    </g>
  );
}

// `passo` é o ângulo das pernas.
function Pessoa({ passo }: { passo: number }) {
  const { COR } = usePaleta();
  const abre = Math.sin(passo) * 30;
  const perna = (angulo: number, cor: string) => (
    <g transform={`rotate(${angulo} 0 150)`}>
      <path d="M-24 140 L-22 290 L24 290 L26 140 Z" fill={cor} {...CONTORNO} />
      <path d="M-24 290 h62 q10 26 -10 28 h-52 z" fill={COR.tinta} {...CONTORNO} />
    </g>
  );
  return (
    <g>
      {perna(-abre, '#3B352C')}
      {perna(abre, COR.tinta)}
      <path d="M-58 -10 q8 -56 62 -56 q58 0 62 62 l-8 164 h-108 z" fill={COR.verde} {...CONTORNO} />
      <circle cx={22} cy={-118} r={52} fill="#C9835A" {...CONTORNO} />
      <path d="M-32 -122 q-6 -66 62 -62 q48 6 44 44 q-40 -4 -58 -22 q-10 28 -48 40 z" fill={COR.tinta} {...CONTORNO} />
      <path d="M58 -114 h6 M46 -92 q10 6 20 0" {...CONTORNO} fill="none" />
      <path d="M2 4 L40 80 L104 44" fill="none" {...CONTORNO} strokeWidth={46} />
      <path d="M2 4 L40 80 L104 44" fill="none" stroke={COR.verde} strokeWidth={28} strokeLinecap="round" strokeLinejoin="round" />
      <rect x={92} y={-12} width={46} height={78} rx={8} fill={COR.tinta} {...CONTORNO} transform="rotate(16 115 27)" />
      <circle cx={104} cy={46} r={20} fill="#C9835A" {...CONTORNO} strokeWidth={6} />
    </g>
  );
}

export function Pedestre() {
  const { COR } = usePaleta();
  const { quadro, fps, total } = useQuadro();
  const x = 130 + (quadro / total) * 700;
  const passo = (quadro / fps) * Math.PI * 3;
  return (
    <g transform="translate(-70 0)">
      <Loja />
      <rect x={-3000} y={560} width={7000} height={34} fill={COR.creme} {...CONTORNO} />
      <rect x={-3000} y={594} width={7000} height={900} fill={COR.tinta} />
      <path d="M-3000 700 H4000" stroke={COR.amarelo} strokeWidth={18} strokeDasharray="90 70" />
      <g transform={`translate(${x} ${282 - Math.abs(Math.cos(passo)) * 10}) scale(0.94)`}>
        <Pessoa passo={passo} />
      </g>
    </g>
  );
}
