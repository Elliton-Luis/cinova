// A obra aparece com verniz velho e craquelado, e um pano limpa até a cor original.
import { prepararPassada } from './base/passada.ts';
import { ruido } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const PASSADAS = 260;
const RAIO_DO_PANO = 0.13; // fração da largura
const FONTE = `
uniform sampler2D obra, frente, mancha, dobraX, dobraY;
uniform vec2 medida;
uniform float limpo;
vec2 pontoDaCelula(ivec2 c) {
  uint h = uint(c.x + 1024) * 2246822519u + uint(c.y + 1024) * 3266489917u;
  h = (h ^ (h >> 15)) * 668265263u;
  return vec2(c) + vec2(float((h >> 4) & 1023u), float((h >> 16) & 1023u)) / 1023.0;
}
void main() {
  vec2 p = (uv * medida + (vec2(texture(dobraX, uv).r, texture(dobraY, uv).r) - 0.5) * 22.0) / 26.0;
  float f1 = 9.0, f2 = 9.0;
  for (int i = -1; i <= 1; i++) for (int j = -1; j <= 1; j++) {
    float d = distance(p, pontoDaCelula(ivec2(floor(p)) + ivec2(i, j)));
    if (d < f1) { f2 = f1; f1 = d; } else if (d < f2) f2 = d;
  }
  float racha = 1.0 - smoothstep(0.02, 0.09, f2 - f1);
  vec3 original = texture(obra, uv).rgb;
  float cinza = dot(original, vec3(0.333));
  vec3 velho = (cinza * 0.5 + original * 0.3) * vec3(0.92, 0.72, 0.38) + vec3(0.13, 0.09, 0.02);
  velho *= (0.72 + 0.45 * texture(mancha, uv).r) * (1.0 - 0.7 * racha);
  float t = texture(frente, uv).r;
  float a = clamp((limpo - t) / 0.012, 0.0, 1.0);
  float umido = exp(-clamp(limpo - t, 0.0, 1.0) / 0.05) * a * step(limpo, 1.08);
  vec3 c = mix(velho, original, a);
  cor = vec4(c * (1.0 + 0.22 * umido) + 0.027 * umido, 1.0);
}`;

// Ordem em que o pano chega a cada ponto: vai e volta, de cima para baixo.
function montarFrente(largura: number, altura: number): Float32Array {
  const borda = ruido(largura, altura, 16, 5, 91);
  const frente = new Float32Array(largura * altura).fill(1.02);
  const raio = largura * RAIO_DO_PANO;
  for (let k = PASSADAS - 1; k >= 0; k--) {
    const u = (k / PASSADAS) * 5;
    const volta = Math.floor(u);
    const x = largura * (0.04 + 0.92 * (volta % 2 ? 1 - (u - volta) : u - volta));
    const y = altura * (0.1 + 0.2 * volta) + altura * 0.047 * Math.sin(u * 13);
    for (let j = Math.max(0, Math.floor(y - raio * 1.3)); j < Math.min(altura, y + raio * 1.3); j++) {
      for (let i = Math.max(0, Math.floor(x - raio * 1.3)); i < Math.min(largura, x + raio * 1.3); i++) {
        if (Math.hypot(i - x, j - y) + (borda[j * largura + i] - 0.5) * raio * 0.5 < raio) frente[j * largura + i] = k / PASSADAS;
      }
    }
  }
  return frente;
}

export const restauro: Efeito = {
  nome: 'restauro',
  diz: 'A verdade estava debaixo da sujeira.',
  frase: 'Limpe a pressa, e a sua ambição aparece como era.',
  pede: [],
  exemplo: 'efeito=restauro',
  segundos_minimos: 4,
  segundos_ideais: 4.8,
  som: { nome: 'papel_deslizando', volume: 0.3 },
  montar(recursos) {
    const { tela, obra, medida, grade, campo, ruido: nuvem } = prepararPassada(recursos);
    const fixos = { obra, medida, frente: campo(montarFrente(grade.largura, grade.altura)), mancha: nuvem(5, 5, 93), dobraX: nuvem(30, 3, 94), dobraY: nuvem(30, 3, 95) };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => desenhar({ ...fixos, limpo: s > 0.8 ? 0.02 + 1.1 * Math.min(1, (s - 0.8) / 3.7) : -1 });
  },
};
