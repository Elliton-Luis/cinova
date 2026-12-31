// Pizza, hambúrguer e café.
import { COR } from '../comum/paleta.ts';
import { CARNE, PAO, vaivem, type Peca } from './peca.ts';
import { CONTORNO } from './traco.tsx';

const ponto = (r: number, graus: number): string => `${Math.cos((graus * Math.PI) / 180) * r} ${Math.sin((graus * Math.PI) / 180) * r}`;
const fatia = (r: number, de: number, ate: number): string => `M0 0 L${ponto(r, de)} A${r} ${r} 0 ${ate - de > 180 ? 1 : 0} 1 ${ponto(r, ate)} Z`;

function Coberturas({ de, ate }: { de: number; ate: number }) {
  const rodelas = [[-52, 92], [-10, 160], [26, 84], [68, 165], [112, 96], [150, 158], [196, 88], [238, 160]];
  return (
    <>
      {rodelas.filter(([a]) => ((a - de + 360) % 360) < ate - de).map(([a, r], i) => (
        <g key={i} transform={`translate(${ponto(r, a)})`}>
          <circle r={33} fill={COR.vermelho} {...CONTORNO} strokeWidth={6} />
          <circle cx={-9} cy={-7} r={6} fill={COR.tinta} opacity={0.35} />
          <ellipse cx={46} cy={24} rx={18} ry={9} fill={COR.verde} {...CONTORNO} strokeWidth={4} transform="rotate(35 46 24)" />
        </g>
      ))}
    </>
  );
}

function Pedaco({ de, ate }: { de: number; ate: number }) {
  return (
    <g>
      <path d={fatia(262, de, ate)} fill={PAO} {...CONTORNO} />
      <path d={fatia(220, de, ate)} fill={COR.amarelo} {...CONTORNO} strokeWidth={6} />
      <Coberturas de={de} ate={ate} />
    </g>
  );
}

// A fatia sai puxando queijo e volta.
export const Pizza: Peca = ({ t }) => {
  const sai = vaivem(t, 1.7);
  const [de, ate] = [-68, -16];
  const meio = -42;
  const longe = 14 + sai * 74;
  return (
    <g transform={`translate(330 340) rotate(${Math.sin(t * 1.4) * 4})`}>
      <Pedaco de={ate} ate={de + 360} />
      {[70, 130, 190].map((r, i) => (
        <path key={r} d={`M${ponto(r, de)} q${18 + i * 6} ${-8} ${ponto(longe, meio)}`} fill="none" stroke={COR.amarelo} strokeWidth={14 - i * 3} strokeLinecap="round" />
      ))}
      <g transform={`translate(${ponto(longe, meio)})`}>
        <Pedaco de={de} ate={ate} />
      </g>
    </g>
  );
};

// As camadas sobem e assentam.
export const Hamburguer: Peca = ({ t }) => {
  const abre = vaivem(t, 1.5) * 26;
  return (
    <g transform="translate(330 0)">
      <path d={`M-236 ${520} h472 q0 70 -70 70 h-332 q-70 0 -70 -70 z`} fill={PAO} {...CONTORNO} />
      <rect x={-248} y={440 - abre} width={496} height={82} rx={40} fill={CARNE} {...CONTORNO} />
      <path d={`M-240 ${412 - abre * 2} h480 v34 h-130 l-42 62 l-42 -62 h-266 z`} fill={COR.amarelo} {...CONTORNO} />
      <rect x={-226} y={372 - abre * 2.6} width={452} height={46} rx={22} fill={COR.vermelho} {...CONTORNO} />
      <path d={`M-252 ${366 - abre * 3.2} q42 -46 84 0 t84 0 t84 0 t84 0 t84 0 t84 0 q-10 42 -52 22 h-400 q-42 20 -52 -22 z`} fill={COR.verde} {...CONTORNO} />
      <g transform={`translate(0 ${-abre * 4})`}>
        <path d="M-240 342 q0 -216 240 -216 t240 216 q0 14 -20 14 h-440 q-20 0 -20 -14 z" fill={PAO} {...CONTORNO} />
        {[[-130, 232], [-52, 182], [30, 214], [112, 176], [150, 268], [-4, 274], [-160, 298], [70, 300]].map(([x, y], i) => (
          <ellipse key={i} cx={x} cy={y} rx={15} ry={9} fill={COR.creme} {...CONTORNO} strokeWidth={4} transform={`rotate(${i * 37} ${x} ${y})`} />
        ))}
      </g>
    </g>
  );
};

// O vapor sobe.
export const Cafe: Peca = ({ t }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const fase = (t * 0.7 + i / 3) % 1;
      return (
        <path key={i} d={`M${230 + i * 90} ${250 - fase * 90} q-40 -34 0 -68 t0 -68`} fill="none" stroke={COR.branco} strokeWidth={24} strokeLinecap="round" opacity={Math.sin(fase * Math.PI)} />
      );
    })}
    <ellipse cx={320} cy={560} rx={270} ry={46} fill={COR.creme} {...CONTORNO} />
    <path d="M462 340 q110 -10 100 66 q-10 78 -128 74" fill="none" stroke={COR.tinta} strokeWidth={64} strokeLinecap="round" />
    <path d="M462 340 q110 -10 100 66 q-10 78 -128 74" fill="none" stroke={COR.creme} strokeWidth={40} strokeLinecap="round" />
    <path d="M150 292 h340 q0 250 -170 262 q-170 -12 -170 -262 z" fill={COR.creme} {...CONTORNO} />
    <ellipse cx={320} cy={292} rx={170} ry={42} fill={COR.branco} {...CONTORNO} />
    <ellipse cx={320} cy={294} rx={142} ry={28} fill={CARNE} />
    <path d="M320 408 c-30 -42 -92 -4 -60 40 l60 56 l60 -56 c32 -44 -30 -82 -60 -40 z" fill={COR.vermelho} {...CONTORNO} strokeWidth={6} />
  </g>
);
