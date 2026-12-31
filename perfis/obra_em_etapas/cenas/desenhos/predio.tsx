// Prédio, etapa 3: a cada andar, pilares, laje e alvenaria; por cima, platibanda e caixa d'água.
import type { Cores } from '../comum/cores.ts';
import { limitar, trecho } from '../comum/ritmo.ts';
import { icada, Pilar } from './casa.tsx';
import { contorno } from './traco.ts';

export const ANDARES = 4;
export const PE_DIREITO = 72;
const LAJE = 14;
export const MEIA_DO_PREDIO = 252;
export const PILARES = [-232, -78, 78, 232];
export const VAOS = [-155, 0, 155];
export const baseDoAndar = (k: number) => -18 - k * PE_DIREITO;
export const TOPO_DO_PREDIO = baseDoAndar(ANDARES);

const passo = (k: number) => k * 0.22;

export const janelaDoAndar = (k: number, x: number) =>
  k === 0 && x === 0 ? { x: -36, y: baseDoAndar(0) - 50, w: 72, h: 50 } : { x: x - 40, y: baseDoAndar(k) - 50, w: 80, h: 36 };

function Andar({ c, k, q3 }: { c: Cores; k: number; q3: number }) {
  const de = passo(k);
  const sobe = trecho(q3, de, de + 0.06);
  if (sobe <= 0) return null;
  const base = baseDoAndar(k);
  const alto = PE_DIREITO - LAJE;
  const laje = limitar((q3 - de - 0.06) / 0.08);
  const parede = trecho(q3, de + 0.12, de + 0.21);
  const em = icada(laje, { x: 330, y: TOPO_DO_PREDIO - 40 }, { x: 0, y: base - PE_DIREITO }, base - PE_DIREITO - 50);
  return (
    <g>
      {parede > 0 ? (
        <g transform={`translate(0 ${base}) scale(1 ${parede})`}>
          <rect x={-232} y={-alto} width={464} height={alto} fill={c.tijolo} {...contorno(c, 2)} />
          <path d={[12, 24, 36, 47].map((y) => `M-232 ${-y} H232`).join(' ')} stroke={c.paredeSombra} strokeWidth={2.5} />
          <path d={Array.from({ length: 40 }, (_, i) => `M${-220 + (i % 10) * 49 + (Math.floor(i / 10) % 2) * 22} ${-Math.floor(i / 10) * 12} v-11`).join(' ')} stroke={c.paredeSombra} strokeWidth={2.5} />
          {VAOS.map((x) => {
            const v = janelaDoAndar(k, x);
            return <rect key={x} x={v.x} y={v.y - base} width={v.w} height={v.h} fill={c.ceu} {...contorno(c, 2.5)} />;
          })}
        </g>
      ) : null}
      {PILARES.map((x) => <Pilar key={x} c={c} x={x} base={base} alto={alto * sobe} arranque={laje <= 0} />)}
      {laje > 0 ? <rect x={em.x - MEIA_DO_PREDIO} y={em.y} width={MEIA_DO_PREDIO * 2} height={LAJE} fill={c.concreto} {...contorno(c)} /> : null}
    </g>
  );
}

// A estrutura e a grua esperam o quadro recuar: antes disso, a lança passaria sobre o texto.
export const obraDoPredio = (p: number): number => limitar((p - 2.4) / 0.6);

export const CAIXA_DAGUA = { de: 0.9, ate: 0.99, x: 96 };

export function EstruturaDoPredio({ c, p }: { c: Cores; p: number }) {
  const q3 = obraDoPredio(p);
  if (q3 <= 0) return null;
  const platibanda = trecho(q3, 0.87, 0.93);
  const caixa = limitar((q3 - CAIXA_DAGUA.de) / (CAIXA_DAGUA.ate - CAIXA_DAGUA.de));
  const em = icada(caixa, { x: 330, y: TOPO_DO_PREDIO - 60 }, { x: CAIXA_DAGUA.x, y: TOPO_DO_PREDIO }, TOPO_DO_PREDIO - 30);
  return (
    <g>
      {Array.from({ length: ANDARES }, (_, k) => <Andar key={k} c={c} k={k} q3={q3} />)}
      {platibanda > 0 ? (
        <rect x={-MEIA_DO_PREDIO} y={TOPO_DO_PREDIO - 24 * platibanda} width={MEIA_DO_PREDIO * 2} height={24 * platibanda} fill={c.concretoEscuro} {...contorno(c)} />
      ) : null}
      {caixa > 0 ? (
        <g transform={`translate(${em.x} ${em.y})`}>
          <rect x={-46} y={-46} width={92} height={46} rx={8} fill={c.concretoClaro} {...contorno(c)} />
          <path d="M-46 -31 H46 M-46 -16 H46" stroke={c.concretoEscuro} strokeWidth={4} />
        </g>
      ) : null}
    </g>
  );
}
