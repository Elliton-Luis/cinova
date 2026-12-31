// Prédio, etapa 4: pintura de baixo para cima, janelas, sacadas, portaria e jardim.
import type { Cores } from '../comum/cores.ts';
import { limitar, trecho } from '../comum/ritmo.ts';
import { Grama } from './canteiro.tsx';
import { Arbusto } from './paisagem.tsx';
import { ANDARES, baseDoAndar, janelaDoAndar, MEIA_DO_PREDIO, TOPO_DO_PREDIO, VAOS } from './predio.tsx';
import { contorno } from './traco.ts';

function Vao({ c, k, x, luz }: { c: Cores; k: number; x: number; luz: number }) {
  const v = janelaDoAndar(k, x);
  const porta = k === 0 && x === 0;
  const acesa = porta || (k * 3 + VAOS.indexOf(x)) % 4 !== 1;
  return (
    <g>
      <rect x={v.x} y={v.y} width={v.w} height={v.h} fill={c.vidro} {...contorno(c)} />
      {acesa ? <rect x={v.x} y={v.y} width={v.w} height={v.h} fill={c.luz} opacity={luz} /> : null}
      <path d={`M${v.x + v.w / 2} ${v.y} v${v.h} M${v.x + 9} ${v.y + 20} l14 -14`} stroke={c.papel} strokeWidth={4} />
      <rect x={v.x} y={v.y} width={v.w} height={v.h} fill="none" {...contorno(c)} />
      {porta ? <path d={`M${v.x - 22} ${v.y - 2} H${v.x + v.w + 22} L${v.x + v.w + 12} ${v.y - 15} H${v.x - 12} Z`} fill={c.cor2} {...contorno(c)} /> : null}
      {!porta && k > 0 && x !== 0 ? (
        <g>
          <path d={`M${v.x - 12} ${v.y + 22} H${v.x + v.w + 12} ${Array.from({ length: 9 }, (_, i) => `M${v.x - 8 + i * 12} ${v.y + 22} V${v.y + 46}`).join(' ')}`} stroke={c.tinta} strokeWidth={3.5} />
          <rect x={v.x - 16} y={v.y + 44} width={v.w + 32} height={8} fill={c.concreto} {...contorno(c, 2)} />
        </g>
      ) : null}
    </g>
  );
}

export function AcabamentoDoPredio({ c, p, luz }: { c: Cores; p: number; luz: number }) {
  const q4 = limitar(p - 3);
  if (q4 <= 0) return null;
  const pintado = trecho(q4, 0.08, 0.46);
  const altura = (-18 - TOPO_DO_PREDIO + 24) * pintado;
  const jardim = trecho(q4, 0.76, 0.92);
  return (
    <g>
      {pintado > 0 ? (
        <>
          <rect x={-MEIA_DO_PREDIO + 10} y={-18 - altura} width={(MEIA_DO_PREDIO - 10) * 2} height={altura} fill={c.parede} {...contorno(c)} />
          {Array.from({ length: ANDARES }, (_, k) => baseDoAndar(k + 1))
            .filter((y) => y > -18 - altura)
            .map((y) => <rect key={y} x={-MEIA_DO_PREDIO} y={y} width={MEIA_DO_PREDIO * 2} height={14} fill={c.paredeSombra} {...contorno(c, 2.5)} />)}
          {pintado < 1 ? <rect x={-MEIA_DO_PREDIO - 20} y={-18 - altura - 12} width={MEIA_DO_PREDIO * 2 + 40} height={12} fill={c.cor1} {...contorno(c)} /> : null}
          {pintado >= 1 ? <rect x={-MEIA_DO_PREDIO} y={TOPO_DO_PREDIO - 24} width={MEIA_DO_PREDIO * 2} height={24} fill={c.cor2} {...contorno(c)} /> : null}
        </>
      ) : null}
      {Array.from({ length: ANDARES }, (_, k) => {
        const q = trecho(q4, 0.46 + k * 0.07, 0.55 + k * 0.07);
        return q > 0 ? (
          <g key={k} opacity={Math.min(1, q * 2)} transform={`translate(0 ${(1 - q) * -30})`}>
            {VAOS.map((x) => <Vao key={x} c={c} k={k} x={x} luz={luz} />)}
          </g>
        ) : null;
      })}
      <g transform={`scale(1 ${jardim})`}>
        <Grama c={c} de={-450} ate={-60} chave="pj" />
        <Grama c={c} de={60} ate={450} chave="pj2" />
      </g>
      {jardim > 0 ? <path d="M-56 -18 H56 V-9 H72 V0 H-72 V-9 H-56 Z" fill={c.concreto} {...contorno(c)} opacity={jardim} /> : null}
      {[-372, -282, 282, 372].map((x, i) => <Arbusto key={x} c={c} x={x} s={trecho(q4, 0.8 + i * 0.03, 0.94 + i * 0.02) * (i % 3 ? 0.8 : 1.2)} />)}
    </g>
  );
}
