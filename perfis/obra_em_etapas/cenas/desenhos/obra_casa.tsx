// A casa inteira no instante `p` (0 = terreno como está, 4 = obra pronta).
import type { Cores } from '../comum/cores.ts';
import { porteDoCaminhao, vaga } from '../comum/mundo.ts';
import { entre, limitar, trecho } from '../comum/ritmo.ts';
import { Andaime } from './andaime.tsx';
import { Guindaste } from './caminhao.tsx';
import { Gabarito, Mato, Monte } from './canteiro.tsx';
import { MaquinasDaFundacao } from './canteiro_maquinas.tsx';
import { AGUAS, CUMEEIRA, EstruturaDaCasa, icada, LAJE, lugarDaAgua, PECAS_DA_LAJE } from './casa.tsx';
import { AcabamentoDaCasa } from './casa_acabamento.tsx';
import { COVAS_DA_CASA, Fundacao } from './fundacao.tsx';

export type PropsDaObra = { c: Cores; p: number; meia: number; t: number; luz: number };

export const montes = (p: number) => trecho(p, 0.36, 0.95) * (1 - 0.45 * trecho(p, 1.84, 2)) * (1 - trecho(p, 3.55, 3.68));

function GuindasteDaCasa({ c, p, meia }: { c: Cores; p: number; meia: number }) {
  const q3 = p - 2;
  if (q3 <= 0.42 || p >= 3.14) return null;
  const parado = Math.min(500, vaga(meia));
  const x = entre(meia + 280, parado, trecho(q3, 0.42, 0.55) - trecho(q3, 1.01, 1.13));
  let gancho = { x: x - 100, y: -330 };
  for (const { x: cx, de, ate } of PECAS_DA_LAJE) {
    if (q3 > de && q3 <= ate) gancho = icada((q3 - de) / (ate - de), { x: 420, y: -320 }, { x: cx, y: LAJE.y }, LAJE.y - 80);
  }
  for (const { lado, de, ate } of AGUAS) {
    if (q3 <= de || q3 > ate) continue;
    const em = lugarDaAgua((q3 - de) / (ate - de));
    gancho = { x: em.x + lado * 170, y: em.y + (LAJE.y + CUMEEIRA) / 2 };
  }
  return <Guindaste c={c} x={x} porte={porteDoCaminhao(meia)} roda={x * 2} gancho={gancho} />;
}

export function ObraCasa({ c, p, meia, luz }: PropsDaObra) {
  const monte = montes(p);
  const lado = Math.min(432, meia - 34);
  return (
    <g>
      <Mato c={c} limpo={limitar(p / 0.22)} />
      <Fundacao c={c} p={p} covas={COVAS_DA_CASA} />
      <Andaime c={c} x={336} altura={258} q={trecho(p, 2.04, 2.16) - trecho(p, 3.6, 3.72)} />
      <EstruturaDaCasa c={c} p={p} />
      <AcabamentoDaCasa c={c} p={p} luz={luz} />
      <Monte c={c} x={-lado} s={monte} />
      <Monte c={c} x={lado} s={monte * 0.85} />
      <Gabarito c={c} q={trecho(p, 0.2, 0.36) - trecho(p, 1.9, 2)} />
      <MaquinasDaFundacao c={c} p={p} meia={meia} covas={COVAS_DA_CASA} />
      <GuindasteDaCasa c={c} p={p} meia={meia} />
    </g>
  );
}
