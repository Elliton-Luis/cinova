// Calçadas, meio-fio, postes, um carro e o verde. No fim, a luz dos postes.
import type { Cores } from '../comum/cores.ts';
import { entre, limitar, trecho } from '../comum/ritmo.ts';
import { Grama } from './canteiro.tsx';
import { Arbusto } from './paisagem.tsx';
import { CarroDeLado, Pessoa } from './gente.tsx';
import { MEIA_DA_PISTA } from './rua.tsx';
import { contorno } from './traco.ts';

function Poste({ c, x, q, luz }: { c: Cores; x: number; q: number; luz: number }) {
  const lado = x < 0 ? 1 : -1;
  if (q <= 0) return null;
  return (
    <g transform={`translate(${x} -20) scale(1 ${q * 0.8})`}>
      <path d={`M${lado * 58} -226 L${lado * 6} 0 H${lado * 118} Z`} fill={c.luz} opacity={0.14 * luz} />
      <path d={`M0 0 V-226 Q0 -250 ${lado * 26} -250 H${lado * 46}`} fill="none" stroke={c.tinta} strokeWidth={13} />
      <path d={`M0 0 V-226 Q0 -250 ${lado * 26} -250 H${lado * 46}`} fill="none" stroke={c.concretoEscuro} strokeWidth={7} />
      <path d={`M${lado * 40} -256 H${lado * 74} L${lado * 68} -236 H${lado * 46} Z`} fill={c.concretoClaro} {...contorno(c)} />
      <rect x={lado < 0 ? -68 : 46} y={-236} width={22} height={9} fill={c.luz} opacity={0.3 + 0.7 * luz} {...contorno(c, 2)} />
    </g>
  );
}

type Props = { c: Cores; p: number; meia: number; t: number; luz: number };

// O carro chega no fim do acabamento e, na cena final, segue o caminho dele.
function Movimento({ c, p, meia, t, luz }: Props) {
  const q4 = limitar(p - 3);
  const chega = entre(-meia - 100, -150, trecho(q4, 0.82, 1));
  const segue = luz > 0 ? trecho(t, 1.2, 5) * 330 : 0;
  const anda = luz > 0 ? trecho(t, 0.5, 5) * 60 : 0;
  return (
    <>
      <Pessoa c={c} x={Math.min(430, meia - 62) - anda} q={trecho(q4, 0.85, 1)} passo={anda} />
      {q4 > 0.82 ? <CarroDeLado c={c} x={chega + segue} luz={luz} /> : null}
    </>
  );
}

export function AcabamentoDaRua(props: Props) {
  const { c, p, luz } = props;
  const q4 = limitar(p - 3);
  if (q4 <= 0) return null;
  const calcada = trecho(q4, 0.42, 0.6);
  return (
    <g>
      {[-1, 1].map((l) => (
        <g key={l} transform={`scale(${l} 1)`} opacity={calcada > 0 ? 1 : 0}>
          <rect x={MEIA_DA_PISTA} y={-20 * calcada} width={700} height={20 * calcada + 16} fill={c.concretoEscuro} {...contorno(c)} />
          <rect x={MEIA_DA_PISTA} y={-24 * calcada} width={20} height={24 * calcada + 30} fill={c.concretoClaro} {...contorno(c)} />
          <path d={Array.from({ length: 12 }, (_, i) => `M${MEIA_DA_PISTA + 60 + i * 56} ${-20 * calcada} v12`).join(' ')} stroke={c.tinta} strokeWidth={2.5} />
        </g>
      ))}
      <g transform={`translate(0 -20) scale(1 ${trecho(q4, 0.74, 0.9)})`}>
        <Grama c={c} de={420} ate={650} chave="rg" />
        <Grama c={c} de={-650} ate={-420} chave="rg2" />
      </g>
      <g transform="translate(0 -20)">
        {[-462, 462].map((x) => <Arbusto key={x} c={c} x={x} s={trecho(q4, 0.8, 0.95)} />)}
      </g>
      {[-392, 392].map((x) => <Poste key={x} c={c} x={x} q={trecho(q4, 0.62, 0.78)} luz={luz} />)}
      <Movimento {...props} />
    </g>
  );
}
