// A rua em corte: galeria de água da chuva, bocas de lobo e as camadas do pavimento.
import type { Cores } from '../comum/cores.ts';
import { limitar, trecho } from '../comum/ritmo.ts';
import { contorno } from './traco.ts';

export const MEIA_DA_PISTA = 326;
export const COVAS_DA_RUA = { xs: [-44, 44], largura: 96, profundidade: 172 };
export const GALERIA = { y: 116, r: 52 };
const BOCA = 298;
export const CAIXA = 58; // fundo da caixa do pavimento

export function Vala({ c, fundos, reaterro }: { c: Cores; fundos: number[]; reaterro: number }) {
  const [a, b] = fundos;
  if (a <= 1 && b <= 1) return null;
  const forma = `M-94 0 L-86 ${a} H0 V${b} H86 L94 0 Z`;
  const topo = Math.max(a, b) * (1 - reaterro);
  return (
    <g>
      <path d={forma} fill={c.ceu} {...contorno(c)} />
      {reaterro > 0 ? (
        <>
          <path d={`M-93 ${topo} L-86 ${a} H86 L93 ${topo} Z`} fill={c.terraClara} {...contorno(c, 2)} />
          <path d={Array.from({ length: 30 }, (_, k) => [-70 + (k % 5) * 35, b - 14 - Math.floor(k / 5) * 29]).filter(([, y]) => y > topo + 6).map(([x, y]) => `M${x} ${y} h.1`).join(' ')} stroke={c.terraEscura} strokeWidth={7} strokeLinecap="round" />
        </>
      ) : null}
    </g>
  );
}

// Tubo de concreto visto de frente.
export function Tubo({ c }: { c: Cores }) {
  return (
    <g>
      <circle r={GALERIA.r} fill={c.concreto} {...contorno(c)} />
      <circle r={GALERIA.r - 13} fill={c.tinta} {...contorno(c)} />
      <path d={`M${-GALERIA.r + 20} 16 Q0 ${GALERIA.r - 6} ${GALERIA.r - 20} 16 Z`} fill={c.vidro} />
    </g>
  );
}

// Caixas sob a sarjeta, ligadas à galeria por tubos inclinados.
export function Bocas({ c, q }: { c: Cores; q: number }) {
  if (q <= 0) return null;
  const tubo = trecho(q, 0.4, 1);
  return (
    <g>
      {[-1, 1].map((l) => {
        const de = { x: l * (BOCA - 18), y: 80 };
        const ate = { x: l * GALERIA.r * 0.8, y: GALERIA.y - 22 };
        const d = `M${de.x} ${de.y} L${de.x + (ate.x - de.x) * tubo} ${de.y + (ate.y - de.y) * tubo}`;
        return (
          <g key={l}>
            {tubo > 0 ? (
              <>
                <path d={d} stroke={c.tinta} strokeWidth={30} />
                <path d={d} stroke={c.concreto} strokeWidth={24} />
                <path d={d} stroke={c.tinta} strokeWidth={8} />
              </>
            ) : null}
            <g transform={`translate(${l * BOCA} 0) scale(1 ${trecho(q, 0, 0.4)})`}>
              <rect x={-28} y={0} width={56} height={100} fill={c.concreto} {...contorno(c)} />
              <rect x={-17} y={5} width={34} height={84} fill={c.tinta} {...contorno(c, 2)} />
              <path d="M-17 5 H17" stroke={c.concretoEscuro} strokeWidth={8} strokeDasharray="5 3" />
            </g>
          </g>
        );
      })}
    </g>
  );
}

const camada = (c: Cores, y: number, h: number, q: number, fill: string, pontos?: string) => {
  if (q <= 0) return null;
  const largura = MEIA_DA_PISTA * 2 * q;
  return (
    <g>
      <rect x={-MEIA_DA_PISTA} y={y} width={largura} height={h} fill={fill} {...contorno(c, 2.5)} />
      {pontos ? <path d={Array.from({ length: Math.floor(largura / 17) }, (_, i) => `M${-MEIA_DA_PISTA + 9 + i * 17} ${y + h / 2 + (i % 3) - 1} h.1`).join(' ')} stroke={pontos} strokeWidth={h * 0.45} strokeLinecap="round" /> : null}
    </g>
  );
};

export function Pavimento({ c, p }: { c: Cores; p: number }) {
  const q3 = limitar(p - 2);
  const q4 = limitar(p - 3);
  const pintura = trecho(q4, 0.4, 0.5);
  const caixa = trecho(q3, 0, 0.12);
  return (
    <g>
      {caixa > 0 ? <rect x={-MEIA_DA_PISTA} y={0} width={MEIA_DA_PISTA * 2 * caixa} height={CAIXA} fill={c.ceu} {...contorno(c, 2.5)} /> : null}
      {camada(c, 38, 20, trecho(q3, 0.14, 0.4), c.concretoEscuro, c.tinta)}
      {camada(c, 18, 20, trecho(q3, 0.44, 0.74), c.concreto, c.concretoEscuro)}
      {camada(c, -2, 20, trecho(q4, 0.06, 0.36), c.asfalto)}
      {pintura > 0 ? [-MEIA_DA_PISTA + 46, -7, MEIA_DA_PISTA - 60].map((x) => <rect key={x} x={x} y={-6} width={14 * pintura} height={5} fill={c.cor1} />) : null}
    </g>
  );
}
