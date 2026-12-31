// Os anéis de um desenho circular giram em velocidades e sentidos diferentes.
import { txt } from '../../_base/leitura_de_params.ts';
import { criarTelaGl } from './base/gl.ts';
import { suave } from './base/ruido.ts';
import { esticar, lerPixels } from './base/tela2d.ts';
import type { Efeito, Params } from './tipos.ts';

const MAXIMO_DE_ANEIS = 32;
const FAIXAS_NO_RAIO = 200;
const JANELA_DO_PICO = 15;
const SEGUNDOS = 5;
const FONTE = `
uniform sampler2D obra;
uniform vec2 centro, tela;
uniform float raio, giro;
uniform float limites[${MAXIMO_DE_ANEIS}];
uniform float velocidades[${MAXIMO_DE_ANEIS + 1}];
void main() {
  vec2 d = uv * tela - centro;
  float r = length(d);
  int anel = 0;
  for (int i = 0; i < ${MAXIMO_DE_ANEIS}; i++) if (limites[i] < r) anel++;
  float a = atan(d.y, d.x) - velocidades[anel] * giro;
  vec2 p = r > raio * 1.1 ? uv * tela : centro + r * vec2(cos(a), sin(a));
  cor = vec4(texture(obra, p / tela).rgb, 1.0);
}`;

/** `area="x,y,raio"`: centro em frações da imagem e raio em fração da largura. */
function lerCirculo(params: Params): { x: number; y: number; raio: number } | null {
  const [x, y, raio] = txt(params, 'area').split(',').map((n) => (n.trim() ? Number(n) : NaN));
  return [x, y, raio].every(Number.isFinite) && raio > 0 ? { x, y, raio } : null;
}

// Os círculos do desenho são os raios em que a tinta se acumula: cada um divide dois anéis.
function acharDivisoes(pixels: Uint8ClampedArray, largura: number, cx: number, cy: number, raio: number): number[] {
  const passo = raio / FAIXAS_NO_RAIO;
  const soma = new Float64Array(FAIXAS_NO_RAIO + 8);
  const conta = new Float64Array(FAIXAS_NO_RAIO + 8);
  for (let i = 0; i < pixels.length; i += 8) {
    const p = i / 4;
    const faixa = Math.floor(Math.hypot((p % largura) - cx, Math.floor(p / largura) - cy) / passo);
    if (faixa >= soma.length) continue;
    soma[faixa] += pixels[i];
    conta[faixa]++;
  }
  const perfil = Array.from(soma, (v, i) => v / (conta[i] || 1));
  const media = perfil.reduce((a, b) => a + b, 0) / perfil.length;
  const tinta = perfil.map((v) => Math.abs(v - media));
  const corte = (tinta.reduce((a, b) => a + b, 0) / tinta.length) * 1.15;
  return tinta
    .map((v, i) => (i >= 44 && v > corte && v === Math.max(...tinta.slice(i - JANELA_DO_PICO, i + JANELA_DO_PICO + 1)) ? (i - 2) * passo : 0))
    .filter(Boolean)
    .slice(0, MAXIMO_DE_ANEIS);
}

export const engrenagem: Efeito = {
  nome: 'engrenagem',
  diz: 'Um sistema que gira sozinho, peça sobre peça.',
  frase: 'A ambição roda como uma máquina que ninguém desliga.',
  pede: [{ parametro: 'area', forma: 'area="x,y,raio" (centro e raio de um desenho circular: mapa do céu, relógio ou mandala; o raio é fração da largura da imagem, como area="0.5,0.5,0.28")', vale: (p) => lerCirculo(p) !== null }],
  exemplo: 'efeito=engrenagem area="0.5,0.5,0.28"',
  segundos_minimos: 3,
  segundos_ideais: SEGUNDOS,
  som: { nome: 'relogio', volume: 0.3, duracao_s: 4 },
  camera(escrita, params) {
    const circulo = lerCirculo(params);
    if (escrita.length || !circulo) return escrita;
    return [{ x: circulo.x, y: circulo.y, zoom: 1.6 }, { x: circulo.x, y: circulo.y, zoom: 1.08 }];
  },
  montar({ canvas, largura, altura, imagem, params }) {
    const tela = criarTelaGl(canvas);
    const obra = esticar(imagem, largura, altura);
    const [w, h] = [obra.width, obra.height];
    const circulo = lerCirculo(params)!;
    const [cx, cy, raio] = [circulo.x * w, circulo.y * h, circulo.raio * w];
    const limites = new Float32Array(MAXIMO_DE_ANEIS).fill(1e9);
    limites.set(acharDivisoes(lerPixels(obra), w, cx, cy, raio));
    const velocidades = Float32Array.from({ length: MAXIMO_DE_ANEIS + 1 }, (_, k) => (k ? (k % 2 ? 0.34 : -0.27) * Math.max(0.2, 1.25 - 0.07 * k) : 0));
    const textura = tela.textura(obra);
    const girar = tela.quadro(FONTE);
    return ({ s }) => {
      // No último segundo o giro freia até parar; depois disso fica parado, sem voltar.
      const t = Math.min(s, SEGUNDOS);
      const freio = Math.max(0, t - (SEGUNDOS - 1));
      const giro = Math.max(0, t - freio * freio * 0.5 - 0.5) * suave(0.3, 1.4, s);
      girar({ obra: textura, limites, velocidades, giro, raio, centro: [cx, cy], tela: [w, h] });
    };
  },
};
