// Etapa 1: a máquina entra, cava uma cova de cada vez, andando para a direita, e sai para a vaga.
import { entre, limitar, trecho } from '../comum/ritmo.ts';
import { alcanceDaEscavadeira, vaga } from '../comum/mundo.ts';

const INICIO = 0.34;
const FIM = 0.94;

export type Covas = { xs: number[]; largura: number; profundidade: number };

const trechoDaCova = (q: number, i: number, total: number) => limitar((q - INICIO - (i * (FIM - INICIO)) / total) / ((FIM - INICIO) / total));

// Quanto cada cova já foi cavada: duas caçambadas.
export const fundoDaCova = (q: number, i: number, { xs, profundidade }: Covas): number => {
  const u = trechoDaCova(q, i, xs.length);
  return profundidade * (trecho(u, 0.16, 0.34) * 0.5 + trecho(u, 0.6, 0.8) * 0.5);
};

function caminhoDoBalde(u: number, x: number, fundo: number) {
  const c = u >= 1 ? 1 : (u * 2) % 1;
  const pontos = [
    [0, x + 50, -72], [0.3, x - 8, Math.max(0, fundo - 14)], [0.52, x + 32, Math.max(0, fundo - 26)], [0.8, x + 62, -104], [1, x + 50, -72],
  ];
  const i = Math.max(1, pontos.findIndex((p) => p[0] >= c));
  const [a, b] = [pontos[i - 1], pontos[i]];
  const q = trecho(c, a[0], b[0]);
  return { x: entre(a[1], b[1], q), y: entre(a[2], b[2], q), carga: c > 0.45 && c < 0.85 };
}

// Onde a escavadeira fica depois de cavar: na vaga, ou onde parou se a tela é estreita.
export const parada = (meia: number, ultima: number): number => (meia < 600 ? Math.min(ultima, meia - 85) : vaga(meia));

export function maquinaNaEscavacao(q: number, meia: number, covas: Covas) {
  const { xs } = covas;
  const total = xs.length;
  const alcance = alcanceDaEscavadeira(meia);
  const primeira = xs[0] + alcance;
  if (q < INICIO) {
    const x = entre(meia + 240, primeira, trecho(q, 0.18, INICIO));
    return { x, alvo: { x: x - 120, y: -72 }, carga: false, anda: -x * 2.5 };
  }
  if (q > FIM) {
    const x = entre(xs[total - 1] + alcance, parada(meia, xs[total - 1] + alcance), trecho(q, FIM, 1));
    return { x, alvo: { x: x - 120, y: -72 }, carga: false, anda: x * 2.5 };
  }
  const i = Math.min(total - 1, Math.floor(((q - INICIO) / (FIM - INICIO)) * total));
  const u = trechoDaCova(q, i, total);
  const x = entre(i ? xs[i - 1] + alcance : primeira, xs[i] + alcance, trecho(u, 0, 0.14));
  const balde = caminhoDoBalde(u, xs[i], fundoDaCova(q, i, covas));
  return { x, alvo: balde, carga: balde.carga, anda: x * 2.5 };
}
