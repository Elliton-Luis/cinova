// A rua ruim de hoje: asfalto velho com buracos, remendos, poça e calçada quebrada.
import type { Cores } from '../comum/cores.ts';
import { limitar } from '../comum/ritmo.ts';
import { MEIA_DA_PISTA } from './rua.tsx';
import { contorno } from './traco.ts';

const ASFALTO_VELHO = '#55585A';
const REMENDO = '#3C3F42';
const POCA = '#8DB4C4';
const MATO = '#6E8B45';
const PLACA = 92;
const FUNDO = 44; // o asfalto velho é grosso: aparece bem no corte

// Buracos fundos, um deles com água.
const BURACOS = [[-214, 46], [-34, 30], [168, 56]];

function Placa({ c, de }: { c: Cores; de: number }) {
  const meio = de + PLACA / 2;
  const buraco = BURACOS.find(([x]) => Math.abs(x - meio) <= PLACA / 2);
  const topo = buraco
    ? `M${de} -14 H${buraco[0] - buraco[1]} L${buraco[0] - buraco[1] * 0.5} 12 L${buraco[0]} 4 L${buraco[0] + buraco[1] * 0.6} 18 L${buraco[0] + buraco[1]} -14 H${de + PLACA}`
    : `M${de} -14 H${de + PLACA}`;
  return (
    <g>
      <path d={`${topo} V${FUNDO} H${de} Z`} fill={ASFALTO_VELHO} {...contorno(c, 2.5)} />
      <path d={`M${meio - 20} -14 l10 18 l-8 12 l12 16`} fill="none" stroke={c.tinta} strokeWidth={2.5} />
    </g>
  );
}

function CalcadaQuebrada({ c, lado }: { c: Cores; lado: number }) {
  return (
    <g transform={`scale(${lado} 1)`}>
      {Array.from({ length: 8 }, (_, i) => {
        const x = MEIA_DA_PISTA + 4 + i * 74;
        const giro = [-9, 5, 0, 11, -4, 0, 7, -6][i];
        return (
          <g key={i} transform={`translate(${x} ${i % 3 ? -6 : -1}) rotate(${giro})`}>
            <rect x={0} y={-12} width={66} height={24} fill={c.concretoEscuro} {...contorno(c, 2.5)} />
            <path d="M28 -12 l6 9 l-5 6 l7 9" fill="none" stroke={c.tinta} strokeWidth={2} />
          </g>
        );
      })}
      {[0, 2, 4].map((i) => <path key={i} d={`M${MEIA_DA_PISTA + 70 + i * 74} -4 q-4 -20 -13 -26 q12 3 14 16 q1 -20 9 -28 q1 17 -2 27 q7 -14 16 -15 q-9 10 -10 26 Z`} fill={MATO} {...contorno(c, 2)} />)}
    </g>
  );
}

// `q` de 0 a 1 arranca as placas, da direita para a esquerda, antes da vala.
export function RuaVelha({ c, meia, q }: { c: Cores; meia: number; q: number }) {
  if (q >= 1) return null;
  const n = Math.ceil((MEIA_DA_PISTA * 2) / PLACA);
  const sai = (ordem: number) => limitar(q * 2.4 - ordem * 0.17);
  const molhado = 1 - limitar(q * 4);
  return (
    <g>
      {Array.from({ length: n }, (_, i) => {
        const s = sai(n - 1 - i);
        const de = -MEIA_DA_PISTA + i * ((MEIA_DA_PISTA * 2 - PLACA) / (n - 1));
        return s >= 1 ? null : <g key={i} transform={`translate(0 ${-46 * s}) rotate(${-8 * s} ${de} 0)`} opacity={1 - s}><Placa c={c} de={de} /></g>;
      })}
      {molhado > 0 ? (
        <g opacity={molhado}>
          <rect x={-150} y={-17} width={70} height={9} fill={REMENDO} {...contorno(c, 2)} />
          <rect x={52} y={-17} width={52} height={9} fill={REMENDO} {...contorno(c, 2)} />
          <path d="M126 -8 Q168 14 210 -8 Q168 -15 126 -8 Z" fill={POCA} {...contorno(c, 2.5)} />
          <path d="M150 -7 H184" stroke={c.papel} strokeWidth={3} />
        </g>
      ) : null}
      <g transform={`scale(1 ${1 - q})`}>{meia > MEIA_DA_PISTA ? [-1, 1].map((l) => <CalcadaQuebrada key={l} c={c} lado={l} />) : null}</g>
    </g>
  );
}
