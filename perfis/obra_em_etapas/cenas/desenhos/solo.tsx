// O terreno em corte: terra vegetal, argila, argila compacta, rocha e redes que já existem.
import { random } from 'remotion';
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

const LADO = 1100;
const FUNDO = 760;

const onda = (x: number, base: number, amplitude: number, fase: number) =>
  base + amplitude * (Math.sin(x / 140 + fase) + 0.5 * Math.sin(x / 53 + fase * 2));

function faixa(topo: number, amplitude: number, fase: number): string {
  const pontos = Array.from({ length: 111 }, (_, i) => {
    const x = -LADO + i * 20;
    return `${x} ${onda(x, topo, amplitude, fase).toFixed(1)}`;
  });
  return `M${pontos.join(' L')} L${LADO} ${FUNDO} L${-LADO} ${FUNDO} Z`;
}

const sorte = (chave: string, i: number) => random(`${chave}${i}`);
const espalhar = (chave: string, quantos: number, de: number, ate: number) =>
  Array.from({ length: quantos }, (_, i) => ({ i, x: -LADO + sorte(`${chave}x`, i) * LADO * 2, y: de + sorte(`${chave}y`, i) * (ate - de), s: sorte(`${chave}s`, i) }));

function Texturas({ c }: { c: Cores }) {
  return (
    <>
      {espalhar('grao', 520, 40, 122).map(({ i, x, y, s }) => (
        <circle key={`g${i}`} cx={x} cy={y} r={1.2 + s * 2.2} fill={s > 0.55 ? c.terraClara : c.terraEscura} />
      ))}
      {espalhar('seixo', 60, 55, 115).map(({ i, x, y, s }) => (
        <ellipse key={`s${i}`} cx={x} cy={y} rx={6 + s * 8} ry={4 + s * 4} fill={c.terraClara} {...contorno(c, 2)} transform={`rotate(${s * 50 - 25} ${x} ${y})`} />
      ))}
      {espalhar('risco', 260, 148, 232).map(({ i, x, y, s }) => (
        <path key={`r${i}`} d={`M${x} ${y + 9} l${10 + s * 8} -${10 + s * 8}`} stroke={c.terra} strokeWidth={2.5} strokeLinecap="round" opacity={0.75} />
      ))}
      {Array.from({ length: 90 }, (_, i) => {
        const x = -LADO + (i % 30) * 75 + sorte('pdx', i) * 30 + (Math.floor(i / 30) % 2) * 37;
        const y = 256 + Math.floor(i / 30) * 62 + sorte('pdy', i) * 20;
        const r = 22 + sorte('pdr', i) * 18;
        return (
          <path key={`p${i}`} d={`M${x - r} ${y + 4} L${x - r * 0.55} ${y - r * 0.55} L${x + r * 0.35} ${y - r * 0.66} L${x + r} ${y - 2} L${x + r * 0.5} ${y + r * 0.55} L${x - r * 0.45} ${y + r * 0.5} Z`} fill={i % 3 ? c.terraEscura : c.linha} opacity={0.55} {...contorno(c, 2)} />
        );
      })}
    </>
  );
}

// Água e esgoto sob as calçadas, dos dois lados.
function Redes({ c, x }: { c: Cores; x: number }) {
  return (
    <>
      {[-x, x].map((cx, i) => (
        <g key={i} transform={`translate(${cx} 72)`}>
          <circle r={i ? 22 : 17} fill={i ? c.concretoEscuro : c.vidroClaro} {...contorno(c)} />
          <circle r={i ? 13 : 9} fill={c.tinta} />
        </g>
      ))}
    </>
  );
}

export function Solo({ c, meia }: { c: Cores; meia: number }) {
  return (
    <g>
      <rect x={-LADO} y={0} width={LADO * 2} height={FUNDO} fill={c.terraFunda} />
      <rect x={-LADO} y={0} width={LADO * 2} height={40} fill={c.terraEscura} />
      <path d={faixa(32, 3, 1)} fill={c.terra} {...contorno(c, 2.5)} />
      <path d={faixa(136, 7, 2.4)} fill={c.terraEscura} {...contorno(c, 2.5)} />
      <path d={faixa(228, 8, 4.1)} fill={c.terraFunda} {...contorno(c, 2.5)} />
      <Texturas c={c} />
      <Redes c={c} x={Math.min(600, meia - 34)} />
      <path d={`M${-LADO} 0 H${LADO}`} {...contorno(c, 4)} />
    </g>
  );
}
