// Casa, etapa 3: pilares, alvenaria, laje, oitão e telhado, nesta ordem.
import type { Cores } from '../comum/cores.ts';
import { entre, limitar, trecho } from '../comum/ritmo.ts';
import { contorno } from './traco.ts';

export const PILARES = [-288, -86, 86, 288];
export const PORTA = { x: -48, y: -190, w: 96, h: 172 };
export const JANELAS = [-188, 188].map((x) => ({ x: x - 64, y: -188, w: 128, h: 104 }));
const VAOS = [PORTA, ...JANELAS];
const FIADAS = 12;
const ALTURA_DA_FIADA = 19.5;
export const TOPO_DA_PAREDE = -18 - FIADAS * ALTURA_DA_FIADA;
export const LAJE = { y: TOPO_DA_PAREDE - 24, h: 24, meia: 322 };
export const CUMEEIRA = LAJE.y - 140;

const assentada = (q3: number, fiada: number) => trecho(q3, 0.16 + fiada * 0.031, 0.21 + fiada * 0.031);

// Trechos de uma fiada entre os vãos, de um pilar de ponta ao outro.
function trechosDaFiada(y: number): [number, number][] {
  const cortes = VAOS.filter((v) => y + ALTURA_DA_FIADA / 2 > v.y && y + ALTURA_DA_FIADA / 2 < v.y + v.h).sort((a, b) => a.x - b.x);
  const bordas = [PILARES[0], ...cortes.flatMap((v) => [v.x, v.x + v.w]), PILARES[PILARES.length - 1]];
  return Array.from({ length: bordas.length / 2 }, (_, i) => [bordas[i * 2], bordas[i * 2 + 1]]);
}

function Alvenaria({ c, q3 }: { c: Cores; q3: number }) {
  return (
    <g>
      {Array.from({ length: FIADAS }, (_, k) => {
        const q = assentada(q3, k);
        if (q <= 0) return null;
        const y = -18 - (k + 1) * ALTURA_DA_FIADA;
        const limite = PILARES[0] + (PILARES[3] - PILARES[0]) * q;
        return trechosDaFiada(y).map(([a, b]) => {
          const fim = Math.min(b, limite);
          if (fim <= a) return null;
          const juntas = Array.from({ length: 20 }, (_, j) => PILARES[0] + j * 39 + (k % 2) * 19.5).filter((x) => x > a + 4 && x < fim - 4);
          return (
            <g key={`${k}_${a}`}>
              <rect x={a} y={y} width={fim - a} height={ALTURA_DA_FIADA} fill={k % 3 ? c.tijolo : c.tijoloClaro} stroke={c.paredeSombra} strokeWidth={2.5} />
              <path d={juntas.map((x) => `M${x} ${y} v${ALTURA_DA_FIADA}`).join(' ')} stroke={c.paredeSombra} strokeWidth={2.5} />
            </g>
          );
        });
      })}
      {VAOS.filter((v) => assentada(q3, Math.round((-18 - v.y) / ALTURA_DA_FIADA)) > 0.5).map((v) => (
        <rect key={v.x} x={v.x - 14} y={v.y - 14} width={v.w + 28} height={14} fill={c.concreto} {...contorno(c, 2)} />
      ))}
    </g>
  );
}

export function Pilar({ c, x, base, alto, arranque = true }: { c: Cores; x: number; base: number; alto: number; arranque?: boolean }) {
  if (alto <= 1) return null;
  return (
    <g>
      <rect x={x - 12} y={base - alto} width={24} height={alto} fill={c.concreto} {...contorno(c)} />
      {arranque ? <path d={`M${x - 6} ${base - alto} v-16 M${x + 6} ${base - alto} v-16`} stroke={c.cor2} strokeWidth={3.5} /> : null}
    </g>
  );
}

// Lugar de uma peça içada: sai do lado do caminhão, passa por cima e desce no apoio.
export function icada(q: number, de: { x: number; y: number }, ate: { x: number; y: number }, alto: number) {
  const anda = trecho(q, 0.1, 0.65);
  return { x: entre(de.x, ate.x, anda), y: entre(entre(de.y, alto, trecho(q, 0, 0.3)), ate.y, trecho(q, 0.65, 1)) };
}

export const PECAS_DA_LAJE = [-215, 0, 215].map((x, i) => ({ x, de: 0.56 + i * 0.07, ate: 0.63 + i * 0.07 }));
export const AGUAS = [{ lado: -1, de: 0.83, ate: 0.91 }, { lado: 1, de: 0.91, ate: 0.99 }];

// A água do telhado sobe pouco: acima dela fica o texto da cena.
export const lugarDaAgua = (q: number) => icada(q, { x: 320, y: -28 }, { x: 0, y: 0 }, -28);

export function Agua({ c, lado }: { c: Cores; lado: number }) {
  const y = LAJE.y;
  const telhas = Array.from({ length: 11 }, (_, i) => i / 11);
  return (
    <g transform={`scale(${lado < 0 ? 1 : -1} 1)`}>
      <path d={`M-364 ${y} L0 ${CUMEEIRA - 4} V${CUMEEIRA + 30} L-288 ${y} Z`} fill={c.cor2Escura} {...contorno(c)} />
      {telhas.map((t) => {
        const x = -364 + t * 364;
        const yy = y + t * (CUMEEIRA - 4 - y);
        return <path key={t} d={`M${x + 3} ${yy - 2} l32 -14 l8 12 q-12 16 -26 12 Z`} fill={c.cor2} {...contorno(c, 2)} />;
      })}
    </g>
  );
}

export function EstruturaDaCasa({ c, p }: { c: Cores; p: number }) {
  const q3 = limitar(p - 2);
  if (q3 <= 0) return null;
  const alto = (-18 - TOPO_DA_PAREDE) * trecho(q3, 0, 0.16);
  const oitao = trecho(q3, 0.76, 0.83);
  return (
    <g>
      <Alvenaria c={c} q3={q3} />
      {PILARES.map((x) => <Pilar key={x} c={c} x={x} base={-18} alto={alto} arranque={q3 < 0.6} />)}
      {PECAS_DA_LAJE.map(({ x, de, ate }) => {
        const q = limitar((q3 - de) / (ate - de));
        if (q <= 0) return null;
        const em = icada(q, { x: 420, y: -320 }, { x, y: LAJE.y }, LAJE.y - 80);
        return <rect key={x} x={em.x - LAJE.meia / 3} y={em.y} width={(LAJE.meia / 3) * 2} height={LAJE.h} fill={c.concreto} {...contorno(c)} />;
      })}
      {oitao > 0 ? (
        <g transform={`translate(0 ${LAJE.y}) scale(1 ${oitao})`}>
          <path d={`M-290 0 L0 ${CUMEEIRA - LAJE.y + 24} L290 0 Z`} fill={c.tijolo} {...contorno(c)} />
          <path d="M-240 -20 H240 M-190 -40 H190 M-140 -60 H140 M-90 -80 H90 M-40 -100 H40" stroke={c.paredeSombra} strokeWidth={2.5} />
        </g>
      ) : null}
      {AGUAS.map(({ lado, de, ate }) => {
        const q = limitar((q3 - de) / (ate - de));
        if (q <= 0) return null;
        const em = lugarDaAgua(q);
        return <g key={lado} transform={`translate(${em.x} ${em.y})`}><Agua c={c} lado={lado} /></g>;
      })}
      {q3 >= 0.99 ? <circle cx={0} cy={CUMEEIRA} r={12} fill={c.cor2Escura} {...contorno(c)} /> : null}
    </g>
  );
}
