// Onde a câmera está em cada instante, sem mostrar a borda da pintura.
import type { PontoDeCamera } from '../parametros.ts';

// O quadro pintado é sempre medido com esta largura: o roteiro fala em frações.
export const LARGURA_DO_QUADRO = 1920;

export const CAMERA_PADRAO: PontoDeCamera[] = [{ x: 0.5, y: 0.5, zoom: 1.02 }, { x: 0.5, y: 0.47, zoom: 1.12 }];
export const CAMERA_AO_LADO: PontoDeCamera[] = [{ x: 0.38, y: 0.5, zoom: 1.04 }, { x: 0.34, y: 0.47, zoom: 1.18 }];

const DURACAO_PADRAO_S = 5;
const MEIA_CURVA_S = 0.25; // a mudança de direção dura o dobro disto
const AMOSTRAS_DA_CURVA = 24;
const PESO_DO_ZOOM = 0.5; // quanto a tela anda, em larguras, quando o zoom muda

// O zoom cresce na mesma razão a cada instante, e o centro anda junto com o tamanho da janela:
// o ponto que é alvo do zoom não desvia para os lados.
function andarNoTrecho(a: PontoDeCamera, b: PontoDeCamera, t: number): PontoDeCamera {
  const [z0, z1] = [Math.max(0.01, a.zoom), Math.max(0.01, b.zoom)];
  const zoom = z0 * (z1 / z0) ** t;
  const f = Math.abs(z1 - z0) < 1e-6 ? t : (1 / z0 - 1 / zoom) / (1 / z0 - 1 / z1);
  return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, zoom };
}

const medirTrecho = (a: PontoDeCamera, b: PontoDeCamera): number =>
  Math.hypot(b.x - a.x, ((b.y - a.y) * 9) / 16) * ((a.zoom + b.zoom) / 2) + Math.abs(Math.log(b.zoom / a.zoom)) * PESO_DO_ZOOM;

// Onde cada ponto é alcançado, de 0 a 1: trecho mais longo leva mais tempo.
function marcarTempos(pontos: PontoDeCamera[]): number[] {
  const trechos = pontos.slice(1).map((b, i) => medirTrecho(pontos[i], b));
  const total = trechos.reduce((soma, v) => soma + v, 0);
  let andado = 0;
  return [0, ...trechos.map((v, i) => (total ? (andado += v) / total : (i + 1) / trechos.length))];
}

function lerNaLinha(pontos: PontoDeCamera[], tempos: number[], p: number): PontoDeCamera {
  const i = Math.max(0, tempos.findIndex((t, k) => k > 0 && p <= t) - 1);
  return andarNoTrecho(pontos[i], pontos[i + 1], (p - tempos[i]) / Math.max(1e-9, tempos[i + 1] - tempos[i]));
}

// Média de janelas que cabem na obra também cabe: a curva nunca passa do ponto nem mostra a borda.
function suavizarMudanca(pontos: PontoDeCamera[], tempos: number[], p: number, meia: number): PontoDeCamera {
  let [x, y, janela] = [0, 0, 0];
  for (let k = 0; k < AMOSTRAS_DA_CURVA; k++) {
    const ponto = lerNaLinha(pontos, tempos, p + meia * ((2 * k + 1) / AMOSTRAS_DA_CURVA - 1));
    [x, y, janela] = [x + ponto.x, y + ponto.y, janela + 1 / ponto.zoom];
  }
  return { x: x / AMOSTRAS_DA_CURVA, y: y / AMOSTRAS_DA_CURVA, zoom: AMOSTRAS_DA_CURVA / janela };
}

/** Percorre os pontos em linha reta e velocidade constante, de `progresso` 0 a 1. */
export function lerPontoNoTempo(pontos: PontoDeCamera[], progresso: number, duracao_s = DURACAO_PADRAO_S): PontoDeCamera {
  if (pontos.length < 2) return pontos[0] ?? CAMERA_PADRAO[0];
  const p = Math.min(1, Math.max(0, progresso));
  const tempos = marcarTempos(pontos);
  const meia = MEIA_CURVA_S / Math.max(0.1, duracao_s);
  const perto = tempos.slice(1, -1).map((t) => Math.abs(p - t)).sort((a, b) => a - b)[0];
  const cabe = Math.min(meia, p, 1 - p);
  return perto < cabe ? suavizarMudanca(pontos, tempos, p, cabe) : lerNaLinha(pontos, tempos, p);
}

const limitar = (valor: number, minimo: number, maximo: number) => Math.min(maximo, Math.max(minimo, valor));

type Tela = { largura: number; altura: number };

type Opcoes = { esquerdaLivre?: boolean; tremor?: { x: number; y: number } };

const medirEscala = (zoom: number, alturaDoQuadro: number, tela: Tela): number =>
  Math.max(tela.largura / LARGURA_DO_QUADRO, tela.altura / alturaDoQuadro) * Math.max(1, zoom);

/** O ponto do roteiro já sem mostrar a borda: o caminho entre pontos assim nunca precisa de conserto. */
export function limitarPonto(ponto: PontoDeCamera, alturaDoQuadro: number, tela: Tela, opcoes: Opcoes = {}): PontoDeCamera {
  const zoom = Math.max(1, ponto.zoom);
  const escala = medirEscala(zoom, alturaDoQuadro, tela);
  const [meiaLargura, meiaAltura] = [tela.largura / 2 / escala / LARGURA_DO_QUADRO, tela.altura / 2 / escala / alturaDoQuadro];
  return { x: limitar(ponto.x, opcoes.esquerdaLivre ? 0 : meiaLargura, 1 - meiaLargura), y: limitar(ponto.y, meiaAltura, 1 - meiaAltura), zoom };
}

export function enquadrarCamera(ponto: PontoDeCamera, alturaDoQuadro: number, tela: Tela, opcoes: Opcoes = {}) {
  const escala = medirEscala(ponto.zoom, alturaDoQuadro, tela);
  const [meiaLargura, meiaAltura] = [tela.largura / 2 / escala, tela.altura / 2 / escala];
  const x = ponto.x * LARGURA_DO_QUADRO + (opcoes.tremor?.x ?? 0);
  const y = ponto.y * alturaDoQuadro + (opcoes.tremor?.y ?? 0);
  const centroX = limitar(x, opcoes.esquerdaLivre ? 0 : meiaLargura, LARGURA_DO_QUADRO - meiaLargura);
  const centroY = limitar(y, meiaAltura, alturaDoQuadro - meiaAltura);
  return { escala, esquerda: tela.largura / 2 - centroX * escala, topo: tela.altura / 2 - centroY * escala };
}
