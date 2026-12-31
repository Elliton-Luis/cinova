// As máquinas das etapas 1 e 2 da casa e do prédio: escavadeira, perfuratriz e betoneira com bomba.
import type { Cores } from '../comum/cores.ts';
import { alcanceDaEscavadeira, porteDoCaminhao, vaga } from '../comum/mundo.ts';
import { entre, trecho } from '../comum/ritmo.ts';
import { Betoneira } from './caminhao.tsx';
import { Escavadeira } from './escavadeira.tsx';
import { maquinaNaEscavacao, parada, type Covas } from './escavacao.tsx';
import { concretado, PONTA_DA_ESTACA } from './fundacao.tsx';
import { contorno } from './traco.ts';

function Perfuratriz({ c, q2, covas }: { c: Cores; q2: number; covas: Covas }) {
  const { xs, profundidade } = covas;
  const sai = trecho(q2, 0.27, 0.34);
  if (q2 <= 0 || sai >= 1) return null;
  const i = Math.min(xs.length - 1, Math.max(0, Math.floor((q2 - 0.04) / 0.05)));
  const x = i ? entre(xs[i - 1], xs[i], trecho(q2, 0.04 + i * 0.05, 0.06 + i * 0.05)) : xs[0];
  const desce = Math.sin(Math.PI * Math.min(1, Math.max(0, (q2 - 0.04 - i * 0.05) / 0.05)));
  const ponta = entre(-40, PONTA_DA_ESTACA - 6, desce);
  const topo = -212;
  return (
    <g transform={`translate(${x + sai * 700} 0)`}>
      <rect x={24} y={-44} width={120} height={44} rx={18} fill={c.tinta} {...contorno(c)} />
      <rect x={52} y={-96} width={72} height={52} fill={c.cor1} {...contorno(c)} />
      <path d={`M-14 ${topo} H14 V-40 H-14 Z M14 -60 L60 -90`} fill={c.cor1Escura} {...contorno(c)} />
      <rect x={-22} y={topo - 14} width={44} height={20} fill={c.cor1} {...contorno(c)} />
      <path d={`M0 ${topo} V${Math.min(ponta, profundidade + 170)}`} stroke={c.concretoClaro} strokeWidth={9} />
      {Array.from({ length: 9 }, (_, k) => ponta - 18 - k * 24 - ((q2 * 900) % 24)).filter((y) => y > topo).map((y) => (
        <path key={y} d={`M-17 ${y} L17 ${y + 14}`} stroke={c.concretoClaro} strokeWidth={6} strokeLinecap="round" />
      ))}
    </g>
  );
}

export function MaquinasDaFundacao({ c, p, meia, covas, estaca = false }: { c: Cores; p: number; meia: number; covas: Covas; estaca?: boolean }) {
  if (p <= 0.16 || p >= 1.93) return null;
  if (p < 1) return <Escavadeira c={c} {...maquinaNaEscavacao(p, meia, covas)} />;
  const q2 = p - 1;
  const sai = trecho(q2, 0, 0.14);
  const estaciona = parada(meia, covas.xs[covas.xs.length - 1] + alcanceDaEscavadeira(meia));
  const chega = trecho(q2, 0.16, 0.3) - trecho(q2, 0.8, 0.93);
  const x = entre(meia + 300, vaga(meia), chega);
  const total = covas.xs.length;
  // A bomba passa de um apoio ao outro e depois enche a viga.
  let bico = { x: covas.xs[total - 1], y: -96 };
  for (let i = total - 2; i >= 0; i--) bico = { x: entre(bico.x, covas.xs[i], trecho(concretado(q2, i + 1, total), 0.8, 1)), y: -96 };
  const naViga = trecho(q2, 0.62, 0.68);
  bico.x = entre(bico.x, covas.xs[0] + (covas.xs[total - 1] - covas.xs[0]) * trecho(q2, 0.68, 0.8), naViga);
  const caindo = (q2 > 0.32 && q2 < 0.6) || (q2 > 0.68 && q2 < 0.8);
  return (
    <g>
      {sai < 1 ? <Escavadeira c={c} x={entre(estaciona, meia + 320, sai)} alvo={{ x: entre(estaciona, meia + 320, sai) - 120, y: -72 }} anda={sai * 700} /> : null}
      {estaca ? <Perfuratriz c={c} q2={q2} covas={covas} /> : null}
      {q2 > 0.15 ? (
        <Betoneira c={c} x={x} porte={porteDoCaminhao(meia)} roda={x * 2} tambor={q2 * 900} bico={bico} aberta={trecho(q2, 0.26, 0.32) - trecho(q2, 0.8, 0.86)} caindo={caindo ? 1 : 0} fundo={q2 < 0.65 ? covas.profundidade - 14 : -18} />
      ) : null}
    </g>
  );
}
