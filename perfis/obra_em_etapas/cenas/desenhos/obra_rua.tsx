// A rua inteira no instante `p`: limpar e cavar, assentar a galeria, fazer a base, acabar.
import type { Cores } from '../comum/cores.ts';
import { porteDoCaminhao, vaga } from '../comum/mundo.ts';
import { entre, limitar, trecho } from '../comum/ritmo.ts';
import { Guindaste } from './caminhao.tsx';
import { Gabarito, Monte } from './canteiro.tsx';
import { icada } from './casa.tsx';
import { fundoDaCova, maquinaNaEscavacao } from './escavacao.tsx';
import { Escavadeira } from './escavadeira.tsx';
import type { PropsDaObra } from './obra_casa.tsx';
import { Rolo } from './rolo.tsx';
import { Bocas, COVAS_DA_RUA, GALERIA, Pavimento, Tubo, Vala } from './rua.tsx';
import { RuaVelha } from './rua_velha.tsx';
import { AcabamentoDaRua } from './rua_acabamento.tsx';

function Maquinas({ c, p, meia }: { c: Cores; p: number; meia: number }) {
  if (p > 0.16 && p < 1) return <Escavadeira c={c} {...maquinaNaEscavacao(p, meia, COVAS_DA_RUA)} />;
  if (p >= 1 && p < 1.14) {
    const x = entre(vaga(meia), meia + 320, trecho(p, 1, 1.14));
    return <Escavadeira c={c} x={x} alvo={{ x: x - 120, y: -72 }} anda={x * 2} />;
  }
  return null;
}

const tuboNoAr = (q2: number) => icada(limitar((q2 - 0.24) / 0.3), { x: 340, y: -130 }, { x: 0, y: GALERIA.y }, -104);

function Camadas({ c, p, meia }: { c: Cores; p: number; meia: number }) {
  const q2 = p - 1;
  const passa = (de: number, ate: number) => trecho(p, de, ate);
  const rolando = p > 2.4 && p < 3.55;
  const caminhao = entre(meia + 300, Math.min(500, vaga(meia)), trecho(q2, 0.08, 0.22) - trecho(q2, 0.64, 0.8));
  // Sem tubo no ar, o gancho fica junto do caminhão: a lança não atravessa o texto.
  const gancho = q2 < 0.56 ? { x: tuboNoAr(q2).x, y: tuboNoAr(q2).y - GALERIA.r } : { x: caminhao - 220, y: -150 };
  const x = entre(meia + 260, -250, passa(2.4, 2.62)) + 500 * passa(2.74, 2.96) - 500 * passa(3.08, 3.3) + entre(0, meia + 100, passa(3.34, 3.52));
  return (
    <g>
      {q2 > 0.08 && q2 < 0.84 ? (
        <Guindaste c={c} x={caminhao} porte={porteDoCaminhao(meia)} roda={q2 * 1500} gancho={gancho} />
      ) : null}
      {rolando ? <Rolo c={c} x={x} chao={p < 2.42 ? 58 : p < 2.74 ? 38 : p < 3.2 ? 18 : -2} /> : null}
    </g>
  );
}

export function ObraRua({ c, p, meia, t, luz }: PropsDaObra) {
  const q1 = Math.min(1, p);
  const q2 = limitar(p - 1);
  const tubo = tuboNoAr(q2);
  return (
    <g>
      <RuaVelha c={c} meia={meia} q={trecho(p, 0.02, 0.2)} />
      <Vala c={c} fundos={COVAS_DA_RUA.xs.map((_, i) => fundoDaCova(q1, i, COVAS_DA_RUA))} reaterro={trecho(q2, 0.76, 0.95)} />
      {q2 > 0.16 ? <g transform={`translate(${tubo.x} ${tubo.y})`}><Tubo c={c} /></g> : null}
      <Pavimento c={c} p={p} />
      <Bocas c={c} q={trecho(q2, 0.56, 0.76)} />
      <AcabamentoDaRua c={c} p={p} meia={meia} t={t} luz={luz} />
      <Monte c={c} x={-Math.min(440, meia - 36)} s={trecho(p, 0.36, 0.95) * (1 - trecho(p, 1.74, 1.98))} />
      <Gabarito c={c} q={trecho(p, 0.2, 0.36) - trecho(p, 1.9, 2)} meia={330} />
      <Maquinas c={c} p={p} meia={meia} />
      <Camadas c={c} p={p} meia={meia} />
    </g>
  );
}
