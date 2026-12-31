// Os pedaços da pintura que racham e caem, cada um no seu tempo.
import { interpolate, random, useCurrentFrame } from 'remotion';
import { CLAMP } from '../../_base/params.ts';
import { Pintura } from './palco.tsx';
import type { Vertice } from './fragmentos.ts';

const GRAVIDADE = 0.55;
const QUADROS_DA_RACHADURA = 6;
const SOME_DE = 22;
const SOME_ATE = 38;

type Props = {
  src: string;
  altura: number;
  pedacos: Vertice[][];
  inicio: number;
  atraso: (x: number, y: number, sorte: number) => number;
  centro: number;
  forca: number;
  semente: string;
};

export const Cacos: React.FC<Props> = ({ src, altura, pedacos, inicio, atraso, centro, forca, semente }) => {
  const quadro = useCurrentFrame();
  const racha = interpolate(quadro, [inicio - QUADROS_DA_RACHADURA, inicio], [0, 1], CLAMP);
  return (
    <>
      {pedacos.map((p, i) => {
        const cx = p.reduce((s, v) => s + v[0], 0) / p.length;
        const cy = p.reduce((s, v) => s + v[1], 0) / p.length;
        const sorte = random(`${semente}r${i}`);
        const giro = random(`${semente}s${i}`) - 0.5;
        const k = Math.max(0, quadro - inicio - atraso(cx, cy, sorte));
        if (k > SOME_ATE) return null;
        const x = (cx - centro) * 0.004 * k * forca + giro * (3 * k + 5 * racha);
        const y = GRAVIDADE * forca * k * k + (sorte - 0.5) * 6 * racha;
        return (
          <Pintura key={i} src={src} altura={altura} style={{
            clipPath: `polygon(${p.map((v) => `${v[0]}px ${v[1]}px`).join(',')})`,
            transformOrigin: `${cx}px ${cy}px`,
            transform: `translate(${x}px,${y}px) rotate(${giro * (k * 2.4 + racha * 0.8)}deg) scale(${1 + 0.002 * racha})`,
            filter: `brightness(${interpolate(k, [0, 26], [1 - 0.12 * racha * random(`${semente}t${i}`), 0.12], CLAMP)})`,
            opacity: interpolate(k, [SOME_DE, SOME_ATE], [1, 0], CLAMP),
          }} />
        );
      })}
    </>
  );
};
