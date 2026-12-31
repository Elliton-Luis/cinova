// A obra queima a partir de baixo, com brasa e fagulhas, e o fundo aparece atrás.
import { criarTelaGl } from './base/gl.ts';
import { equalizar, ruido, sorteio, suave } from './base/ruido.ts';
import { esticar } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const FAGULHAS = 260;
const FONTE = `
uniform sampler2D obra, fundo, frente, fino;
uniform float p, s;
void main() {
  float n = texture(fino, uv).r;
  float m = texture(frente, uv).r + n * 0.02 - p;
  float chama = clamp(m / 0.085, 0.0, 1.0);
  vec3 c = m < 0.0 ? texture(fundo, uv).rgb : texture(obra, uv).rgb * (0.08 + 0.92 * pow(chama, 0.7));
  float brasa = exp(-pow(m / 0.0075, 2.0)) * (0.65 + 0.35 * sin(n * 40.0 + s * 9.0));
  float halo = exp(-pow(m / 0.028, 2.0)) * 0.45 + exp(-pow(m / 0.07, 2.0)) * 0.14;
  c += vec3(1.0, 0.59, 0.16) * (brasa * 1.3 + halo * step(0.0, p) * (1.0 - step(1.05, p)));
  cor = vec4(c, 1.0);
}`;
const VERTICE_DA_FAGULHA = `#version 300 es
in vec2 a0; in float a1; in float a2;
uniform vec2 tela;
out float vida;
void main() {
  vida = a2;
  gl_PointSize = a1;
  gl_Position = vec4(a0.x / tela.x * 2.0 - 1.0, 1.0 - a0.y / tela.y * 2.0, 0.0, 1.0);
}`;
const COR_DA_FAGULHA = `#version 300 es
precision highp float;
in float vida; out vec4 cor;
void main() {
  float borda = 1.0 - smoothstep(0.3, 0.5, length(gl_PointCoord - 0.5));
  cor = vec4(vec3(1.0, 0.75, 0.28) * (1.0 - vida * 0.4), borda * (1.0 - vida));
}`;

// Distância do canto aceso mais ruído, repartida para o fogo andar em passo parecido.
function montarFrente(largura: number, altura: number): Float32Array {
  const n = ruido(largura, altura, 6, 6, 11);
  const campo = n.map((v, i) => {
    const [x, y] = [(i % largura) / largura, Math.floor(i / largura) / altura];
    return Math.hypot(x - 0.62, (y - 0.95) / 1.4) + v * 0.38;
  });
  return equalizar(campo);
}

// Cada fagulha nasce num ponto da brasa daquele instante e sobe.
function montarFagulhas(frente: Float32Array, grade: { largura: number; altura: number }, escala: number) {
  const ordem = Uint32Array.from(frente.keys()).sort((a, b) => frente[a] - frente[b]);
  const sortear = sorteio(5);
  const bases = Array.from({ length: FAGULHAS }, () => [sortear(), sortear(), sortear()]);
  return (p: number, s: number): Float32Array => {
    let [baixo, alto] = [0, ordem.length];
    while (baixo < alto) {
      const meio = (baixo + alto) >> 1;
      if (frente[ordem[meio]] < p) baixo = meio + 1;
      else alto = meio;
    }
    const dados = new Float32Array(FAGULHAS * 4);
    if (p <= 0 || p >= 1) return dados;
    bases.forEach(([v, fase, lugar], j) => {
      const idade = (s * (0.2 + v * 0.9) + fase) % 1;
      const janela = Math.floor(ordem.length * 0.012);
      const i = ordem[Math.max(0, Math.min(ordem.length - 1, baixo - janela / 2 + Math.floor(lugar * janela)))];
      const x = ((i % grade.largura) + Math.sin(idade * 7 + j) * 20) * escala;
      const y = (Math.floor(i / grade.largura) - idade * 95) * escala;
      dados.set([x, y, j % 3 === 0 ? 7 : 4, idade], j * 4);
    });
    return dados;
  };
}

export const fogo: Efeito = {
  nome: 'fogo',
  diz: 'O velho queima, e aparece o que estava atrás.',
  frase: 'A ambição queima tudo o que a gente jurou.',
  pede: [{ parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/atras.jpg" (o que aparece depois do fogo)' }],
  exemplo: 'efeito=fogo fundo_limpo="originais/imagens/atras.jpg"',
  segundos_minimos: 3,
  segundos_ideais: 3.9,
  som: { nome: 'brasa', volume: 0.4, duracao_s: 4 },
  montar({ canvas, largura, altura, imagem, fundo }) {
    const tela = criarTelaGl(canvas);
    const grade = { largura: Math.round(largura / 2), altura: Math.round(altura / 2) };
    const frente = montarFrente(grade.largura, grade.altura);
    const texturas = {
      obra: tela.textura(esticar(imagem, largura, altura)),
      fundo: tela.textura(esticar(fundo!, largura, altura)),
      frente: tela.campo(frente, grade.largura, grade.altura),
      fino: tela.campo(ruido(grade.largura, grade.altura, 60, 3, 23), grade.largura, grade.altura),
    };
    const queimar = tela.quadro(FONTE);
    const soltar = tela.pontos(VERTICE_DA_FAGULHA, COR_DA_FAGULHA, [2, 1, 1]);
    const fagulhas = montarFagulhas(frente, grade, 2);
    return ({ s }) => {
      const p = suave(0, 3.9, s) * 1.12 - 0.06;
      queimar({ ...texturas, p, s });
      soltar({ tela: [largura, altura] }, fagulhas(p, s));
    };
  },
};
