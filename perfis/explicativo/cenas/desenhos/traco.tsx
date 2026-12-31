// Traço comum a todos os desenhos: espessura constante e cantos redondos.
import type { ReactNode } from 'react';
import type { Cores } from '../comum/cores.ts';
import type { TemaDoDesenho } from '../comum/parametros.ts';

export const ESPESSURA = 6;

// Depois deste instante, em segundos, todo desenho está parado na pose final.
export const FIM_DA_ACAO_S = 2.8;

// `t`: segundos desde que a estação acendeu. 0 antes disso.
export type PropsDesenho = { c: Cores; t: number; tema?: TemaDoDesenho };

export const traco = (c: Cores, largura = ESPESSURA) => ({
  stroke: c.linha, strokeWidth: largura, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const,
});

export function Certo({ c, x, y, r, escala = 1, cor }: { c: Cores; x: number; y: number; r: number; escala?: number; cor?: string }) {
  if (escala <= 0) return null;
  return (
    <g transform={`translate(${x} ${y}) scale(${escala})`}>
      <circle r={r} fill={cor ?? c.cor1} {...traco(c)} />
      <path d={`M${-r * 0.45} ${r * 0.02} L${-r * 0.12} ${r * 0.36} L${r * 0.46} ${-r * 0.3}`} fill="none" stroke={c.branco === c.fundo ? c.linha : c.branco} strokeWidth={r * 0.22} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function Planta({ c, x, escala = 1 }: { c: Cores; x: number; escala?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${escala})`}>
      <path d="M0 -54 C-50 -66 -58 -118 -46 -138 C-14 -126 2 -96 0 -54 Z" fill={c.cor1} {...traco(c)} />
      <path d="M0 -54 C50 -66 58 -118 46 -138 C14 -126 -2 -96 0 -54 Z" fill={c.cor1Escura} {...traco(c)} />
      <path d="M0 -54 C-24 -92 -18 -140 0 -168 C18 -140 24 -92 0 -54 Z" fill={c.cor1} {...traco(c)} />
      <path d="M-34 -56 H34 L26 0 H-26 Z" fill={c.cor2} {...traco(c)} />
    </g>
  );
}

export const Grupo = ({ x = 0, y = 0, giro = 0, escala = 1, children }: { x?: number; y?: number; giro?: number; escala?: number; children: ReactNode }) => (
  <g transform={`translate(${x} ${y}) rotate(${giro}) scale(${escala})`}>{children}</g>
);
