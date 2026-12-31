// Caminhões do canteiro: rodas, cabine, betoneira com bomba e guindaste.
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

export function Roda({ c, x, giro, r = 27 }: { c: Cores; x: number; giro: number; r?: number }) {
  return (
    <g transform={`translate(${x} ${-r}) rotate(${giro})`}>
      <circle r={r} fill={c.tinta} {...contorno(c)} />
      <circle r={r * 0.52} fill={c.concreto} />
      <path d={`M${-r * 0.4} 0 H${r * 0.4} M0 ${-r * 0.4} V${r * 0.4}`} stroke={c.tinta} strokeWidth={3.5} />
    </g>
  );
}

// Visto de lado, com a cabine à direita.
function Chassi({ c, giro }: { c: Cores; giro: number }) {
  return (
    <>
      <rect x={-105} y={-58} width={220} height={16} fill={c.tinta} {...contorno(c)} />
      <path d="M62 -58 V-124 Q62 -132 70 -132 H104 L126 -96 V-44 H62 Z" fill={c.cor1} {...contorno(c)} />
      <path d="M72 -122 H100 L116 -96 H72 Z" fill={c.vidroClaro} {...contorno(c, 2.5)} />
      <rect x={116} y={-70} width={12} height={12} fill={c.cor2} {...contorno(c, 2)} />
      {[-72, -14, 88].map((x) => <Roda key={x} c={c} x={x} giro={giro} />)}
    </>
  );
}

type Ponto = { x: number; y: number };

const Lanca = ({ c, pontos, grossura }: { c: Cores; pontos: Ponto[]; grossura: number }) => {
  const d = `M${pontos.map((pt) => `${pt.x} ${pt.y}`).join(' L')}`;
  return (
    <>
      <path d={d} fill="none" stroke={c.tinta} strokeWidth={grossura + 6} strokeLinecap="round" strokeLinejoin="round" />
      <path d={d} fill="none" stroke={c.cor1} strokeWidth={grossura} strokeLinecap="round" strokeLinejoin="round" />
      {pontos.slice(1, -1).map((pt, i) => <circle key={i} cx={pt.x} cy={pt.y} r={7} fill={c.concretoClaro} {...contorno(c)} />)}
    </>
  );
};

type Betoneira = { c: Cores; x: number; porte: number; roda: number; tambor: number; bico: Ponto; aberta: number; caindo: number; fundo: number };

// `aberta`: quanto a bomba está estendida. `caindo`: jato de concreto até `fundo`.
export function Betoneira({ c, x, porte, roda, tambor, bico, aberta, caindo, fundo }: Betoneira) {
  const base = { x: x - 4 * porte, y: -150 * porte };
  const ponta = { x: base.x + (bico.x - base.x) * aberta, y: base.y - 30 + (bico.y - base.y + 30) * aberta };
  const joelho = { x: (base.x + ponta.x) / 2 + 40 * aberta, y: base.y - 30 - 34 * aberta };
  return (
    <g>
      <g transform={`translate(${x} 0) scale(${porte})`}>
        <Chassi c={c} giro={roda} />
        <g transform="translate(-34 -112) rotate(-12)">
          <clipPath id="tambor-da-betoneira"><ellipse rx={80} ry={50} /></clipPath>
          <ellipse rx={80} ry={50} fill={c.concretoClaro} />
          <g clipPath="url(#tambor-da-betoneira)">
            {[-2, -1, 0, 1, 2, 3].map((i) => <path key={i} d={`M${i * 52 - 40 + (tambor % 52)} -60 l44 120`} stroke={c.cor2} strokeWidth={17} />)}
          </g>
          <ellipse rx={80} ry={50} fill="none" {...contorno(c)} />
          <path d="M-80 -14 L-98 -10 V14 L-80 18 Z" fill={c.tinta} />
        </g>
      </g>
      {aberta > 0.02 ? (
        <>
          <Lanca c={c} pontos={[base, joelho, ponta]} grossura={11} />
          <path d={`M${ponta.x} ${ponta.y} q2 12 0 30`} stroke={c.tinta} strokeWidth={10} strokeLinecap="round" />
          {caindo > 0 ? <path d={`M${ponta.x} ${ponta.y + 32} V${fundo}`} stroke={c.concreto} strokeWidth={9} strokeDasharray="22 6" strokeDashoffset={-tambor * 2} strokeLinecap="round" /> : null}
        </>
      ) : null}
    </g>
  );
}

type Guindaste = { c: Cores; x: number; porte: number; roda: number; gancho: Ponto; carga?: { largura: number } | null };

export function Guindaste({ c, x, porte, roda, gancho }: Guindaste) {
  const base = { x: x - 26 * porte, y: -112 * porte };
  const ponta = { x: gancho.x + 24, y: Math.min(gancho.y - 45, -200) };
  return (
    <g>
      <g transform={`translate(${x} 0) scale(${porte})`}>
        <Chassi c={c} giro={roda} />
        <rect x={-105} y={-88} width={150} height={30} fill={c.cor1Escura} {...contorno(c)} />
        <rect x={-42} y={-124} width={34} height={38} fill={c.cor1} {...contorno(c)} />
        {[-106, 30].map((px) => <path key={px} d={`M${px} -48 V-6 m-14 0 h28`} fill="none" {...contorno(c, 7)} />)}
      </g>
      <Lanca c={c} pontos={[base, ponta]} grossura={14} />
      <path d={`M${ponta.x} ${ponta.y} L${gancho.x} ${gancho.y}`} stroke={c.papel} strokeWidth={3} />
      <path d={`M${gancho.x} ${gancho.y - 4} v10 a7 7 0 1 1 -9 6`} fill="none" stroke={c.cor1} strokeWidth={5} strokeLinecap="round" />
    </g>
  );
}
