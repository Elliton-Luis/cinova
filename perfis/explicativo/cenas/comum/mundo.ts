// O mundo das estações: onde cada uma fica, o caminho entre elas e a câmera. Só contas.
import { misto } from './ritmo.ts';

export type Ponto = { x: number; y: number };
export type Camera = { foco: Ponto; tela: Ponto; z: number; mapa: number };

const CENTRO_DO_DESENHO = -235;
const ALTURA_DO_CAMINHO = 24;
const ZOOM_DA_ENTRADA = 0.86;
// O rótulo do mapa: distância abaixo da estação e caixa.
export const ROTULO = { abaixo: 96, altura: 80 };
// Onde a caixa do rótulo mais baixo pode terminar: deitado, a 40 px da borda; em pé, acima da faixa da rede social.
// Em pé há folga: a medida da letra varia alguns pixels.
const FIM_DO_ROTULO = { deitado: 1080 - 40, emPe: 1560 };
// Em pé com rótulos, o desenho mais alto começa abaixo do título.
const TOPO_DO_MAPA_EM_PE = 500;
const ALTURA_DO_DESENHO = 500;

// Uma estação por vez (`etapa`) ou o caminho inteiro (`mapa`). Deitado anda para a direita; em pé, desce.
const MEDIDAS = {
  deitado: {
    etapa: { passo: 1600, z: 1.19, tela: { x: 960, y: 652 }, ponta: 780, entrada: { x: -430, y: 0 } },
    mapa: { passo: 660, desvio: 200, caixa: { w: 1740, h: 660 }, tela: { x: 960, y: 680 }, ponta: 400, teto: 0.82 },
  },
  emPe: {
    etapa: { passo: 1500, z: 1.4, tela: { x: 540, y: 1080 }, ponta: 900, entrada: { x: 0, y: -170 } },
    mapa: { passo: 470, desvio: 420, caixa: { w: 960, h: 1000 }, tela: { x: 540, y: 1075 }, ponta: 620, teto: 0.82 },
  },
};

type Estacoes = (i: number, p: number) => Ponto;
type Curva = [Ponto, Ponto, Ponto, Ponto];

const lado = (i: number): number => (i % 2 ? 1 : -1);
const medidas = (deitado: boolean) => (deitado ? MEDIDAS.deitado : MEDIDAS.emPe);
const posicaoNoMapa = (i: number, deitado: boolean): Ponto => {
  const { mapa } = medidas(deitado);
  return deitado ? { x: i * mapa.passo, y: -lado(i) * mapa.desvio } : { x: lado(i) * mapa.desvio, y: i * mapa.passo };
};

// `p`: 0 é a vista de uma estação, 1 é a vista do caminho inteiro.
function criarEstacoes(deitado: boolean): Estacoes {
  const { passo } = medidas(deitado).etapa;
  return (i, p) => {
    const na = deitado ? { x: i * passo, y: 0 } : { x: 0, y: i * passo };
    const no = posicaoNoMapa(i, deitado);
    return { x: misto(na.x, no.x, p), y: misto(na.y, no.y, p) };
  };
}

// O centro, o zoom e o lugar na tela da vista do caminho inteiro.
function enquadrarMapa(total: number, deitado: boolean, rotulado: boolean) {
  const { mapa } = medidas(deitado);
  const todos = Array.from({ length: total }, (_, i) => posicaoNoMapa(i, deitado));
  const [xs, ys] = [todos.map((e) => e.x), todos.map((e) => e.y)];
  const centro = { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2 + CENTRO_DO_DESENHO };
  // A largada e a chegada também cabem na tela. Em pé, no mapa, elas saem de lado e não pedem altura.
  const cabe = Math.min(
    mapa.teto,
    mapa.caixa.w / (Math.max(...xs) - Math.min(...xs) + (deitado ? 2 * mapa.ponta + 160 : 660)),
    mapa.caixa.h / (Math.max(...ys) - Math.min(...ys) + 570),
  );
  // Em pé com rótulos, o mapa inteiro fica entre o título e o limite de baixo: se preciso, ele diminui.
  const vao = FIM_DO_ROTULO.emPe - TOPO_DO_MAPA_EM_PE - ROTULO.altura;
  const z = !deitado && rotulado ? Math.min(cabe, vao / (Math.max(...ys) - Math.min(...ys) + ALTURA_DO_DESENHO + ROTULO.abaixo)) : cabe;
  // Com rótulos, o mapa sobe o que for preciso para o rótulo mais baixo caber.
  const baseDoRotulo = (Math.max(...ys) + ROTULO.abaixo - centro.y) * z + ROTULO.altura;
  const fim = deitado ? FIM_DO_ROTULO.deitado : FIM_DO_ROTULO.emPe;
  const tela = rotulado ? { x: mapa.tela.x, y: Math.min(mapa.tela.y, fim - baseDoRotulo) } : mapa.tela;
  return { centro, z, tela };
}

// Câmera entre a estação `i` (p = 0) e o mapa (p = 1). `entrada`: ainda a caminho da primeira.
function criarCamera(deitado: boolean, estacao: Estacoes, noMapa: ReturnType<typeof enquadrarMapa>) {
  const { etapa } = medidas(deitado);
  return (i: number, p: number, entrada = false): Camera => {
    const base = estacao(i, p);
    const desvio = entrada ? etapa.entrada : { x: 0, y: 0 };
    const de = { x: base.x + desvio.x, y: base.y + desvio.y + CENTRO_DO_DESENHO };
    const z = etapa.z * (entrada ? ZOOM_DA_ENTRADA : 1);
    return {
      foco: { x: misto(de.x, noMapa.centro.x, p), y: misto(de.y, noMapa.centro.y, p) },
      tela: { x: misto(etapa.tela.x, noMapa.tela.x, p), y: misto(etapa.tela.y, noMapa.tela.y, p) },
      z: z ** (1 - p) * noMapa.z ** p,
      mapa: p,
    };
  };
}

function criarCaminho(total: number, deitado: boolean, estacao: Estacoes) {
  const { etapa, mapa } = medidas(deitado);
  // A largada (`sinal` -1) e a chegada (1), a partir da estação `i`.
  const fora = (i: number, sinal: number, p: number): Ponto => {
    const de = estacao(i, p);
    if (deitado) return { x: de.x + sinal * misto(etapa.ponta, mapa.ponta, p), y: de.y };
    return { x: de.x - lado(i) * mapa.ponta * p, y: de.y + sinal * etapa.ponta * (1 - p) };
  };

  // Trecho `k` do caminho: da estação k à seguinte. -1 é a largada; `total - 1` é a chegada.
  const trecho = (k: number, p: number): Curva => {
    const a = k < 0 ? fora(0, -1, p) : estacao(k, p);
    const b = k >= total - 1 ? fora(total - 1, 1, p) : estacao(k + 1, p);
    const onda = (1 - p) * (deitado ? 110 : 300) * lado(k + 2);
    const [dx, dy] = [(b.x - a.x) / 2, (b.y - a.y) / 2];
    const pontos: Curva = deitado
      ? [a, { x: a.x + dx, y: a.y + onda }, { x: b.x - dx, y: b.y - onda }, b]
      : [a, { x: a.x + onda, y: a.y + dy }, { x: b.x - onda, y: b.y - dy }, b];
    return pontos.map((q) => ({ x: q.x, y: q.y + ALTURA_DO_CAMINHO })) as Curva;
  };

  // Ponto do caminho em `s`: -1 é a largada, `i` é a estação i, `total` é a chegada.
  const noCaminho = (s: number, p: number): Ponto => {
    const k = Math.min(total - 1, Math.max(-1, Math.floor(s)));
    const u = Math.min(1, Math.max(0, s - k));
    const [a, b, c, d] = trecho(k, p);
    const bezier = (e: 'x' | 'y') => (1 - u) ** 3 * a[e] + 3 * (1 - u) ** 2 * u * b[e] + 3 * (1 - u) * u * u * c[e] + u ** 3 * d[e];
    return { x: bezier('x'), y: bezier('y') };
  };

  return { trecho, noCaminho };
}

export function criarMundo(total: number, deitado: boolean, rotulado = false) {
  const estacao = criarEstacoes(deitado);
  const camera = criarCamera(deitado, estacao, enquadrarMapa(total, deitado, rotulado));
  return { total, deitado, estacao, camera, ...criarCaminho(total, deitado, estacao) };
}

export type Mundo = ReturnType<typeof criarMundo>;

// Passagem de uma câmera a outra, com um leve recuo no meio.
export function viajar(de: Camera, para: Camera, q: number, recuo = 0.08): Camera {
  const ponto = (a: Ponto, b: Ponto): Ponto => ({ x: misto(a.x, b.x, q), y: misto(a.y, b.y, q) });
  return {
    foco: ponto(de.foco, para.foco),
    tela: ponto(de.tela, para.tela),
    z: de.z ** (1 - q) * para.z ** q * (1 - recuo * Math.sin(Math.PI * q)),
    mapa: misto(de.mapa, para.mapa, q),
  };
}

export const aproximar = (c: Camera, fator: number): Camera => ({ ...c, z: c.z * fator });
