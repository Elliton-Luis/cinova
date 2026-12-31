// Covas, sapatas ou estacas com bloco, viga baldrame e reaterro, em corte.
import type { Cores } from '../comum/cores.ts';
import { entre, trecho } from '../comum/ritmo.ts';
import { fundoDaCova, type Covas } from './escavacao.tsx';
import { contorno } from './traco.ts';

export const COVAS_DA_CASA: Covas = { xs: [-288, -86, 86, 288], largura: 128, profundidade: 158 };
export const COVAS_DO_PREDIO: Covas = { xs: [-232, -78, 78, 232], largura: 112, profundidade: 124 };
export const PONTA_DA_ESTACA = 250;

const forma = (x: number, meiaBoca: number, fundo: number) => `M${x - meiaBoca} 0 L${x - meiaBoca + 8} ${fundo} H${x + meiaBoca - 8} L${x + meiaBoca} 0 Z`;

// A concretagem de cada ponto de apoio, um depois do outro, da direita para a esquerda.
export const concretado = (q2: number, i: number, total: number): number => {
  const passo = 0.28 / total;
  const de = 0.32 + (total - 1 - i) * passo;
  return trecho(q2, de, de + passo);
};

function Apoio({ c, x, fundo, nivel, armado, estaca, furo }: { c: Cores; x: number; fundo: number; nivel: number; armado: number; estaca: boolean; furo: number }) {
  const sobe = (1 - armado) * -110;
  const base = fundo - 9;
  const forma_ = estaca ? `M-46 0 V-46 H46 V0 Z` : `M-52 0 V-24 L-17 -54 H17 L52 -24 V0 Z`;
  const ate = fundo + (PONTA_DA_ESTACA - fundo) * furo;
  return (
    <g>
      {estaca && furo > 0 ? <rect x={x - 17} y={fundo} width={34} height={ate - fundo} fill={nivel > 0 ? c.concreto : c.tinta} {...contorno(c, 2.5)} /> : null}
      {estaca && nivel > 0 ? <path d={`M${x - 8} ${fundo} V${ate - 8} M${x + 8} ${fundo} V${ate - 8}`} stroke={c.cor2Escura} strokeWidth={2.5} strokeDasharray="12 7" /> : null}
      {armado > 0 ? <rect x={x - 56} y={base} width={112} height={9} fill={c.concretoEscuro} {...contorno(c, 2)} /> : null}
      {armado > 0 ? (
        <path transform={`translate(${x} ${base + sobe})`} d="M-42 -10 H42 M-42 -10 v-8 M-21 -10 v-6 M0 -10 v-6 M21 -10 v-6 M42 -10 v-8 M-9 -10 V-128 M9 -10 V-128 M-9 -62 H9 M-9 -90 H9" fill="none" stroke={c.cor2} strokeWidth={3.5} />
      ) : null}
      {nivel > 0 ? (
        <g transform={`translate(${x} ${base}) scale(1 ${nivel})`}>
          <path d={forma_} fill={c.concreto} {...contorno(c)} />
          <path d={estaca ? 'M-36 -10 H36 M-36 -34 H36' : 'M-42 -11 H42'} stroke={c.cor2Escura} strokeWidth={3} strokeDasharray="10 6" />
        </g>
      ) : null}
      {nivel >= 1 ? (
        <>
          <rect x={x - 16} y={22} width={32} height={base - (estaca ? 46 : 54) - 22} fill={c.concreto} {...contorno(c)} />
          <path d={`M${x - 7} 24 V${base - 30} M${x + 7} 24 V${base - 30}`} stroke={c.cor2Escura} strokeWidth={2.5} strokeDasharray="10 6" />
        </>
      ) : null}
    </g>
  );
}

function Baldrame({ c, q2, de, ate }: { c: Cores; q2: number; de: number; ate: number }) {
  const formas = trecho(q2, 0.6, 0.68);
  const cheia = trecho(q2, 0.68, 0.8);
  const semForma = trecho(q2, 0.84, 0.9);
  if (formas <= 0) return null;
  const largura = ate - de;
  return (
    <g>
      <path d={`M${de} 3 H${de + largura * formas}`} stroke={c.cor2} strokeWidth={4} strokeDasharray="16 5" />
      {cheia > 0 ? <rect x={de} y={-18} width={largura * cheia} height={42} fill={c.concreto} {...contorno(c)} /> : null}
      {cheia > 0 ? <path d={`M${de + 8} -8 H${de + largura * cheia - 8} M${de + 8} 14 H${de + largura * cheia - 8}`} stroke={c.cor2Escura} strokeWidth={2.5} strokeDasharray="14 8" /> : null}
      {semForma < 1 ? (
        <g opacity={1 - semForma}>
          {[24, -25].map((y) => <rect key={y} x={de - 6} y={y} width={(largura + 12) * formas} height={7} fill={c.madeira} {...contorno(c, 2)} />)}
          {Array.from({ length: 11 }, (_, i) => de + (largura / 10) * i).filter((x) => x <= de + largura * formas).map((x) => <rect key={x} x={x - 3} y={-32} width={6} height={14} fill={c.madeira} {...contorno(c, 2)} />)}
        </g>
      ) : null}
    </g>
  );
}

type Props = { c: Cores; p: number; covas: Covas; estaca?: boolean };

export function Fundacao({ c, p, covas, estaca = false }: Props) {
  const q1 = Math.min(1, p);
  const q2 = Math.min(1, Math.max(0, p - 1));
  const { xs, largura } = covas;
  const reaterro = trecho(q2, 0.84, 1);
  return (
    <g>
      {xs.map((x, i) => {
        const fundo = fundoDaCova(q1, i, covas);
        if (fundo <= 1) return null;
        const nivel = entre(0, 1, concretado(q2, i, xs.length));
        const furo = estaca ? trecho(q2, 0.04 + i * 0.05, 0.12 + i * 0.05) : 0;
        const topo = fundo * (1 - reaterro);
        const meia = largura / 2;
        return (
          <g key={x}>
            <path d={forma(x, meia, fundo)} fill={c.ceu} {...contorno(c)} />
            {reaterro > 0 ? (
              <>
                <path d={`M${x - meia + (8 * topo) / fundo} ${topo} L${x - meia + 8} ${fundo} H${x + meia - 8} L${x + meia - (8 * topo) / fundo} ${topo} Z`} fill={c.terraClara} {...contorno(c, 2)} />
                <path d={Array.from({ length: 16 }, (_, k) => `M${x - meia + 16 + (k % 4) * ((largura - 32) / 3)} ${fundo - 16 - Math.floor(k / 4) * 32} h.1`).filter((_, k) => fundo - 16 - Math.floor(k / 4) * 32 > topo + 6).join(' ')} stroke={c.terraEscura} strokeWidth={7} strokeLinecap="round" />
              </>
            ) : null}
            <Apoio c={c} x={x} fundo={fundo} nivel={nivel} armado={trecho(q2, 0.12 + i * 0.02, 0.24 + i * 0.02)} estaca={estaca} furo={furo} />
          </g>
        );
      })}
      <Baldrame c={c} q2={q2} de={xs[0] - 22} ate={xs[xs.length - 1] + 22} />
    </g>
  );
}
