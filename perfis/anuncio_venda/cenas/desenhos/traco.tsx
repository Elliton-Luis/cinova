// Peças de desenho usadas em mais de uma cena.
import type { ReactNode } from 'react';
import { COR } from '../comum/paleta.ts';
import type { Caixa } from '../comum/quadro.ts';
import { CARTAZ, estiloDaLetra, medirTexto } from '../comum/titular.tsx';

export const CONTORNO = { stroke: COR.tinta, strokeWidth: 9, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const };

// Desenho com medidas próprias, encaixado na caixa e apoiado na base dela.
export function Desenho({ caixa, largura, altura, filtro, children }: { caixa: Caixa; largura: number; altura: number; filtro?: string; children: ReactNode }) {
  return (
    <svg
      viewBox={`0 0 ${largura} ${altura}`}
      preserveAspectRatio="xMidYMax meet"
      style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h, overflow: 'visible', filter: filtro }}
    >
      {children}
    </svg>
  );
}

// Uma linha de letra dentro de um desenho: encolhe para caber na largura.
export function Letreiro({ texto, x, y, largura, tamanho, cor = COR.tinta }: { texto: string; x: number; y: number; largura: number; tamanho: number; cor?: string }) {
  const corpo = Math.min(tamanho, (largura / medirTexto(texto, CARTAZ)) * 100);
  return (
    <text x={x} y={y} textAnchor="middle" dominantBaseline="central" fill={cor} style={{ ...estiloDaLetra(CARTAZ), fontSize: corpo }}>
      {texto}
    </text>
  );
}

export function Moeda({ x, y, r, giro }: { x: number; y: number; r: number; giro: number }) {
  const larguraVista = Math.max(0.18, Math.abs(Math.cos(giro)));
  return (
    <g transform={`translate(${x} ${y}) scale(${larguraVista} 1)`}>
      <circle r={r} fill={COR.amarelo} {...CONTORNO} strokeWidth={6} />
      <circle r={r * 0.66} fill="none" {...CONTORNO} strokeWidth={4} />
      <rect x={-r * 0.1} y={-r * 0.4} width={r * 0.2} height={r * 0.8} fill={COR.tinta} />
    </g>
  );
}
