// A figura se desfaz em grãos, da esquerda para a direita, e o vento leva.
import { criarTelaGl } from './base/gl.ts';
import { ruido, sorteio } from './base/ruido.ts';
import { esticar, lerPixels, novaTela } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const GRAOS = 52000;
const INICIO_S = 0.1;
const ESPALHA_S = 2.6;
const FONTE = `
uniform sampler2D obra, fundo, mascara, frente;
uniform float limite;
void main() {
  float foi = step(texture(frente, uv).r, limite) * texture(mascara, uv).a;
  cor = vec4(mix(texture(obra, uv).rgb, texture(fundo, uv).rgb, clamp(foi * 1.6, 0.0, 1.0)), 1.0);
}`;
const VERTICE_DO_GRAO = `#version 300 es
in vec2 a0; in vec3 a1; in vec4 a2; in float a3;
uniform vec2 tela; uniform float s, escala;
out vec4 tinta;
void main() {
  float e = s - a2.x;
  if (e <= 0.0 || e >= a3) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; tinta = vec4(0.0); return; }
  vec2 p = a0 + escala * vec2(a2.y * pow(e, 1.5) + 9.0 * sin(a2.w + e * 5.0), a2.z * pow(e, 1.3) + 9.0 * cos(a2.w + e * 4.0));
  tinta = vec4(a1, 1.0 - e / a3);
  gl_PointSize = 2.0 * escala;
  gl_Position = vec4(p.x / tela.x * 2.0 - 1.0, 1.0 - p.y / tela.y * 2.0, 0.0, 1.0);
}`;
const COR_DO_GRAO = `#version 300 es
precision highp float;
in vec4 tinta; out vec4 cor;
void main() { cor = tinta; }`;

// Máscara um pouco maior que a figura, para não sobrar contorno.
function engordar(recorte: HTMLCanvasElement): HTMLCanvasElement {
  const borrada = esticar(recorte, recorte.width, recorte.height, 'blur(14px)');
  const contexto = novaTela(recorte.width, recorte.height);
  for (let i = 0; i < 24; i++) contexto.drawImage(borrada, 0, 0);
  contexto.drawImage(recorte, 0, 0);
  return contexto.canvas;
}

function montarGraos(obra: Uint8ClampedArray, figura: Uint8ClampedArray, frente: Float32Array, largura: number) {
  const dentro: number[] = [];
  for (let i = 0; i < frente.length; i++) if (figura[i * 4 + 3] > 127) dentro.push(i);
  let [menor, maior] = [Infinity, -Infinity];
  for (const i of dentro) [menor, maior] = [Math.min(menor, frente[i]), Math.max(maior, frente[i])];
  for (let i = 0; i < frente.length; i++) frente[i] = (frente[i] - menor) / (maior - menor || 1);
  const sortear = sorteio(3);
  const entre = (a: number, b: number) => a + sortear() * (b - a);
  const graos = new Float32Array(dentro.length ? GRAOS * 10 : 0);
  for (let g = 0; g < graos.length / 10; g++) {
    const i = dentro[Math.floor(sortear() * dentro.length)];
    const tinta = [0, 1, 2].map((c) => (obra[i * 4 + c] * 1.25 + 12) / 255);
    graos.set([i % largura, Math.floor(i / largura), ...tinta, INICIO_S + ESPALHA_S * frente[i], entre(60, 230), entre(-95, 20), entre(0, 6.28), entre(0.7, 1.7)], g * 10);
  }
  return graos;
}

export const poeira: Efeito = {
  nome: 'poeira',
  diz: 'O que parecia firme vira pó e o vento leva.',
  frase: 'A ambição passa, e o nome de quem subiu some com o vento.',
  pede: [
    { parametro: 'recorte', forma: 'recorte="originais/imagens/obra_recorte.png" (a figura que vira pó)' },
    { parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/obra_fundo.jpg" (o fundo sem a figura)' },
  ],
  exemplo: 'efeito=poeira recorte="originais/imagens/obra_recorte.png" fundo_limpo="originais/imagens/obra_fundo.jpg"',
  segundos_minimos: 3,
  segundos_ideais: 4.4,
  som: { nome: 'vento', volume: 0.4, duracao_s: 4 },
  montar({ canvas, largura, altura, imagem, recorte, fundo }) {
    const tela = criarTelaGl(canvas);
    const obra = esticar(imagem, largura, altura);
    const figura = esticar(recorte!, largura, altura);
    const [w, h] = [obra.width, obra.height];
    const n = ruido(w, h, 9, 5, 7);
    const frente = n.map((v, i) => ((i % w) / w) * 0.75 + v * 0.45);
    const graos = montarGraos(lerPixels(obra), lerPixels(figura), frente, w);
    const texturas = {
      obra: tela.textura(obra),
      fundo: tela.textura(esticar(fundo!, largura, altura)),
      mascara: tela.textura(engordar(figura)),
      frente: tela.campo(frente, w, h),
    };
    const apagar = tela.quadro(FONTE);
    const soprar = tela.pontos(VERTICE_DO_GRAO, COR_DO_GRAO, [2, 3, 4, 1]);
    let carregados = false;
    return ({ s }) => {
      apagar({ ...texturas, limite: s <= INICIO_S ? -1 : (s - INICIO_S) / ESPALHA_S });
      soprar({ tela: [w, h], s, escala: w / 1280 }, carregados ? undefined : graos);
      carregados = true;
    };
  },
};
