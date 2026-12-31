// O prédio inteiro no instante `p`.
import { limitar, trecho } from '../comum/ritmo.ts';
import { Andaime } from './andaime.tsx';
import { Gabarito, Mato, Monte } from './canteiro.tsx';
import { MaquinasDaFundacao } from './canteiro_maquinas.tsx';
import { icada } from './casa.tsx';
import { COVAS_DO_PREDIO, Fundacao } from './fundacao.tsx';
import { Grua } from './grua.tsx';
import { montes, type PropsDaObra } from './obra_casa.tsx';
import { ANDARES, baseDoAndar, CAIXA_DAGUA, EstruturaDoPredio, obraDoPredio, PE_DIREITO, TOPO_DO_PREDIO } from './predio.tsx';
import { AcabamentoDoPredio } from './predio_acabamento.tsx';

// O gancho acompanha a peça que está no ar.
function gancho(q3: number) {
  for (let k = 0; k < ANDARES; k++) {
    const q = (q3 - k * 0.22 - 0.06) / 0.08;
    const y = baseDoAndar(k) - PE_DIREITO;
    if (q > 0 && q <= 1) return icada(q, { x: 330, y: TOPO_DO_PREDIO - 40 }, { x: 0, y }, y - 50);
  }
  const q = (q3 - CAIXA_DAGUA.de) / (CAIXA_DAGUA.ate - CAIXA_DAGUA.de);
  if (q > 0) {
    const em = icada(Math.min(1, q), { x: 330, y: TOPO_DO_PREDIO - 60 }, { x: CAIXA_DAGUA.x, y: TOPO_DO_PREDIO }, TOPO_DO_PREDIO - 30);
    return { x: em.x, y: em.y - 46 };
  }
  return { x: 280, y: -365 };
}

export function ObraPredio({ c, p, meia, luz }: PropsDaObra) {
  const monte = montes(p);
  const lado = Math.min(432, meia - 34);
  const q3 = obraDoPredio(p);
  return (
    <g>
      <Mato c={c} limpo={limitar(p / 0.22)} />
      <Fundacao c={c} p={p} covas={COVAS_DO_PREDIO} estaca />
      <Andaime c={c} x={282} altura={302} q={trecho(p, 2.04, 2.16) - trecho(p, 3.62, 3.74)} />
      <EstruturaDoPredio c={c} p={p} />
      <AcabamentoDoPredio c={c} p={p} luz={luz} />
      <Monte c={c} x={-lado} s={monte} />
      <Monte c={c} x={lado} s={monte * 0.85} />
      <Gabarito c={c} q={trecho(p, 0.2, 0.36) - trecho(p, 1.9, 2)} meia={320} />
      <MaquinasDaFundacao c={c} p={p} meia={meia} covas={COVAS_DO_PREDIO} estaca />
      <Grua c={c} x={Math.min(430, meia - 105)} gancho={gancho(q3)} erguida={trecho(p, 2.36, 2.48) - trecho(p, 3.02, 3.16)} />
    </g>
  );
}
