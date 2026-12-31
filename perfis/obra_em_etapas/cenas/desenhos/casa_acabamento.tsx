// Casa, etapa 4: reboco e pintura, janelas, porta, calçada e jardim. No fim, as luzes.
import type { Cores } from '../comum/cores.ts';
import { limitar, trecho } from '../comum/ritmo.ts';
import { CUMEEIRA, JANELAS, LAJE, PORTA, TOPO_DA_PAREDE } from './casa.tsx';
import { Arbusto } from './paisagem.tsx';
import { Grama } from './canteiro.tsx';
import { contorno } from './traco.ts';

const DE = -304;
const ATE = 304;
const furo = (v: { x: number; y: number; w: number; h: number }) => `M${v.x} ${v.y}h${v.w}v${v.h}h${-v.w}Z`;

function Pintura({ c, q4 }: { c: Cores; q4: number }) {
  const q = trecho(q4, 0.08, 0.44);
  if (q <= 0) return null;
  const x = DE + (ATE - DE) * q;
  const alturaDoRolo = -120 + Math.sin(q * 34) * 92;
  return (
    <g>
      <clipPath id="parede-pintada"><rect x={DE - 4} y={CUMEEIRA} width={x - DE + 4} height={-CUMEEIRA} /></clipPath>
      <g clipPath="url(#parede-pintada)">
        <path d={`M${DE} -18 V${TOPO_DA_PAREDE} H${ATE} V-18 Z ${furo(PORTA)} ${JANELAS.map(furo).join(' ')}`} fillRule="evenodd" fill={c.parede} {...contorno(c)} />
        <path d={`M-290 ${LAJE.y} L0 ${CUMEEIRA + 24} L290 ${LAJE.y} Z`} fill={c.parede} {...contorno(c)} />
        <path d={`M${DE} -18 H${PORTA.x} V-44 H${DE} Z M${PORTA.x + PORTA.w} -18 H${ATE} V-44 H${PORTA.x + PORTA.w} Z`} fill={c.terra} {...contorno(c, 2.5)} />
      </g>
      <rect x={-LAJE.meia} y={LAJE.y} width={(LAJE.meia * 2 * (x - DE)) / (ATE - DE)} height={LAJE.h} fill={c.paredeSombra} {...contorno(c)} />
      {q < 1 ? (
        <g transform={`translate(${x} ${alturaDoRolo})`}>
          <path d={`M0 0 H22 V44 L44 ${-alturaDoRolo - 20}`} fill="none" stroke={c.concretoClaro} strokeWidth={6} />
          <rect x={-12} y={-38} width={20} height={76} rx={8} fill={c.cor1} {...contorno(c)} />
        </g>
      ) : null}
    </g>
  );
}

function Janela({ c, v, luz }: { c: Cores; v: (typeof JANELAS)[number]; luz: number }) {
  return (
    <g>
      <rect x={v.x} y={v.y} width={v.w} height={v.h} fill={c.papel} {...contorno(c)} />
      <rect x={v.x + 9} y={v.y + 9} width={v.w - 18} height={v.h - 18} fill={c.vidro} {...contorno(c, 2)} />
      <rect x={v.x + 9} y={v.y + 9} width={v.w - 18} height={v.h - 18} fill={c.luz} opacity={luz} />
      <path d={`M${v.x + v.w / 2} ${v.y + 9} v${v.h - 18} M${v.x + 9} ${v.y + v.h / 2} h${v.w - 18}`} {...contorno(c, 5)} />
      <path d={`M${v.x + 18} ${v.y + 38} l20 -20 M${v.x + 26} ${v.y + 46} l8 -8`} stroke={c.papel} strokeWidth={4} strokeLinecap="round" opacity={0.8 * (1 - luz)} />
      <rect x={v.x - 10} y={v.y + v.h} width={v.w + 20} height={12} fill={c.concreto} {...contorno(c, 2.5)} />
      <rect x={v.x + 4} y={v.y + v.h + 12} width={v.w - 8} height={20} fill={c.cor2Escura} {...contorno(c, 2.5)} />
      {[0, 1, 2, 3, 4].map((i) => <circle key={i} cx={v.x + 18 + i * 23} cy={v.y + v.h + 11} r={9} fill={i % 2 ? c.folha : c.folhaClara} {...contorno(c, 2)} />)}
    </g>
  );
}

function Porta({ c, luz }: { c: Cores; luz: number }) {
  const { x, y, w, h } = PORTA;
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={c.papel} {...contorno(c)} />
      <rect x={x + 8} y={y + 8} width={w - 16} height={h - 8} fill={c.cor2Escura} {...contorno(c, 2.5)} />
      <path d={`M${x + 22} ${y + 30} h${w - 44} v52 h${-(w - 44)} Z M${x + 22} ${y + 98} h${w - 44} v54 h${-(w - 44)} Z`} fill="none" {...contorno(c, 2.5)} />
      <circle cx={x + w - 20} cy={y + 94} r={6} fill={c.cor1} {...contorno(c, 2)} />
      <path d={`M${x - 20} ${y - 12} H${x + w + 20} L${x + w + 8} ${y - 30} H${x - 8} Z`} fill={c.concreto} {...contorno(c)} />
      {[x - 18, x + w + 18].map((lx) => (
        <g key={lx}>
          <path d={`M${lx - 20} -18 L${lx - 8} ${y + 42} h16 L${lx + 20} -18 Z`} fill={c.luz} opacity={0.22 * luz} />
          <rect x={lx - 8} y={y + 20} width={16} height={24} rx={4} fill={c.concretoClaro} {...contorno(c, 2)} />
          <rect x={lx - 8} y={y + 20} width={16} height={24} rx={4} fill={c.luz} opacity={luz} />
        </g>
      ))}
    </g>
  );
}

const cai = (q4: number, de: number) => trecho(q4, de, de + 0.09);

export function AcabamentoDaCasa({ c, p, luz }: { c: Cores; p: number; luz: number }) {
  const q4 = limitar(p - 3);
  if (q4 <= 0) return null;
  const jardim = (de: number) => trecho(q4, de, de + 0.14);
  return (
    <g>
      <Pintura c={c} q4={q4} />
      {JANELAS.map((v, i) => {
        const q = cai(q4, 0.46 + i * 0.08);
        return q > 0 ? <g key={v.x} transform={`translate(0 ${(1 - q) * -46})`} opacity={Math.min(1, q * 3)}><Janela c={c} v={v} luz={luz} /></g> : null;
      })}
      {cai(q4, 0.62) > 0 ? <g transform={`translate(0 ${(1 - cai(q4, 0.62)) * -36})`} opacity={Math.min(1, cai(q4, 0.62) * 3)}><Porta c={c} luz={luz} /></g> : null}
      <g transform={`scale(1 ${jardim(0.7)})`}>
        <Grama c={c} de={-470} ate={-64} chave="jardim" />
        <Grama c={c} de={64} ate={470} chave="jardim2" />
      </g>
      {jardim(0.72) > 0 ? <path d={`M-58 -18 H58 V-9 H74 V0 H-74 V-9 H-58 Z`} fill={c.concreto} {...contorno(c)} opacity={jardim(0.72)} /> : null}
      {[-372, 372].map((x, i) => <Arbusto key={x} c={c} x={x} s={jardim(0.76 + i * 0.03) * 1.25} />)}
      {[-286, -94, 94, 286].map((x, i) => <Arbusto key={x} c={c} x={x} s={jardim(0.79 + i * 0.02) * 0.75} />)}
    </g>
  );
}
