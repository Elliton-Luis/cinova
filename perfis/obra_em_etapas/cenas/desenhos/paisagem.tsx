// O que não muda com a obra: papel milimetrado, nuvens, vizinhança ao longe e árvores.
import { random } from 'remotion';
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

export function Grade({ c, largura, altura }: { c: Cores; largura: number; altura: number }) {
  const passo = 48;
  const linhas = (n: number, desenho: (v: number) => string) => Array.from({ length: Math.ceil(n / passo) }, (_, i) => desenho(i * passo + ((n % passo) / 2))).join(' ');
  return <path d={`${linhas(largura, (x) => `M${x} 0 V${altura}`)} ${linhas(altura, (y) => `M0 ${y} H${largura}`)}`} stroke={c.grade} strokeWidth={1.5} fill="none" />;
}

// `vento` vai de -1 a 1 e volta a 0 no fim de cada cena: o corte não mostra salto.
export function Nuvens({ c, meia, vento }: { c: Cores; meia: number; vento: number }) {
  const lugares = [[-0.82, -430, 1], [0.74, -505, 0.8], [0.9, -300, 0.55], [-0.6, -250, 0.45]];
  return (
    <g>
      {lugares.map(([x, y, s], i) => (
        <path key={i} transform={`translate(${x * meia + vento * 34 * (i % 2 ? -1 : 1)} ${y}) scale(${s})`} d="M-104 24 C-140 24 -138 -22 -100 -20 C-102 -56 -50 -68 -28 -42 C-10 -88 68 -74 66 -30 C114 -40 140 24 94 24 Z" fill={c.nuvem} />
      ))}
    </g>
  );
}

export function Vizinhanca({ c, meia }: { c: Cores; meia: number }) {
  return (
    <g>
      {[-1, 1].map((lado) => (
        <g key={lado} transform={`scale(${lado} 1)`}>
          {Array.from({ length: 4 }, (_, i) => {
            const x = Math.max(360, meia - 420) + i * 165;
            const h = 90 + random(`viz${i}`) * 90;
            return (
              <g key={i} fill={c.distante}>
                <path d={i % 2 ? `M${x} 0 V${-h} H${x + 120} V0 Z` : `M${x} 0 V${-h} L${x + 65} ${-h - 55} L${x + 130} ${-h} V0 Z`} />
                {[0, 1].map((k) => <rect key={k} x={x + 24 + k * 50} y={-h + 24} width={28} height={30} fill={c.ceu} />)}
              </g>
            );
          })}
        </g>
      ))}
    </g>
  );
}

export function Arvore({ c, x, vento, escala = 1 }: { c: Cores; x: number; vento: number; escala?: number }) {
  return (
    <g transform={`translate(${x} 0) scale(${escala})`}>
      <path d="M-12 0 L-7 -96 L7 -96 L12 0 Z M-4 -70 L-30 -112 M4 -84 L28 -124" fill={c.terraEscura} {...contorno(c)} />
      <g transform={`rotate(${vento * 1.6} 0 -96)`}>
        <path d="M-62 -108 C-100 -122 -90 -176 -52 -176 C-62 -224 -8 -248 16 -214 C46 -240 90 -208 70 -172 C106 -160 94 -106 56 -108 C40 -82 8 -86 0 -100 C-18 -80 -54 -86 -62 -108 Z" fill={c.folha} {...contorno(c)} />
        <path d="M-52 -148 q14 -14 30 -6 M-4 -200 q18 -12 32 2 M30 -144 q16 -10 30 2 M-30 -112 q14 -10 28 -2" fill="none" stroke={c.folhaClara} strokeWidth={5} strokeLinecap="round" />
      </g>
    </g>
  );
}

export function Arbusto({ c, x, s = 1 }: { c: Cores; x: number; s?: number }) {
  if (s <= 0) return null;
  return (
    <g transform={`translate(${x} 0) scale(${s})`}>
      <path d="M-42 0 C-54 -28 -26 -44 -14 -32 C-10 -60 30 -56 26 -30 C52 -38 56 -6 42 0 Z" fill={c.folha} {...contorno(c)} />
      <path d="M-28 -14 q10 -10 20 -4 M4 -34 q10 -8 18 0 M16 -12 q8 -8 16 -2" fill="none" stroke={c.folhaClara} strokeWidth={4} strokeLinecap="round" />
    </g>
  );
}
