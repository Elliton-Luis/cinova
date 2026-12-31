// A obra racha em cacos, e ouro líquido enche as rachaduras.
import { prepararPassada } from './base/passada.ts';
import { sorteio, suave } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const CACOS = 30;
const FONTE = `
uniform sampler2D obra, dobraX, dobraY, brilho, grao;
uniform vec2 medida;
uniform float px[${CACOS}], py[${CACOS}], ox[${CACOS}], oy[${CACOS}];
uniform float solto, rachado, enchido, s;
void main() {
  vec2 p = uv * medida;
  vec2 torto = p + (vec2(texture(dobraX, uv).r, texture(dobraY, uv).r) - 0.5) * 90.0;
  float f1 = 1e9, f2 = 1e9; int caco = 0;
  for (int i = 0; i < ${CACOS}; i++) {
    float d = distance(torto, vec2(px[i], py[i]));
    if (d < f1) { f2 = f1; f1 = d; caco = i; } else if (d < f2) f2 = d;
  }
  float e = f2 - f1;
  vec3 c = texture(obra, uv - vec2(ox[caco], oy[caco]) * solto / medida).rgb;
  c *= 1.0 - clamp((2.2 + 5.0 * solto - e) / 1.6, 0.0, 1.0) * rachado * 0.94;
  float longe = distance(uv, vec2(0.5, 0.3)) / 0.86;
  float br = texture(brilho, uv).r;
  float chega = clamp((enchido - longe - 0.1 * br) / 0.05, 0.0, 1.0);
  float largo = 5.2 + 3.0 * texture(grao, uv).r;
  float ouro = clamp((largo - e) / 1.5, 0.0, 1.0) * chega;
  float reflexo = clamp(1.0 - abs(e - largo * 0.35) / (largo * 0.4), 0.0, 1.0);
  float vivo = 0.55 + 0.45 * sin(br * 26.0 + s * 2.2 + p.x * 0.006);
  c = mix(c, vec3(0.69, 0.43, 0.11) * (0.55 + 0.6 * vivo) + vec3(0.63, 0.59, 0.37) * reflexo * vivo, ouro);
  c += vec3(0.55, 0.31, 0.08) * chega * exp(-pow(e / 16.0, 2.0)) * 0.45;
  cor = vec4(c, 1.0);
}`;

function partir(altura: number) {
  const sortear = sorteio(29);
  const entre = (a: number, b: number) => a + sortear() * (b - a);
  const lista = (criar: () => number) => Float32Array.from({ length: CACOS }, criar);
  return {
    px: lista(() => entre(150, 1130)), py: lista(() => entre(-20, altura + 20)),
    ox: lista(() => entre(-15, 15)), oy: lista(() => Math.abs(entre(-15, 15)) * 0.8),
  };
}

export const ouro: Efeito = {
  nome: 'ouro',
  diz: 'Quebrou, mas ganhou valor.',
  frase: 'Perder a corrida ensinou o que a ambição não ensinava.',
  pede: [],
  exemplo: 'efeito=ouro',
  segundos_minimos: 4,
  segundos_ideais: 5,
  som: { nome: 'sino', volume: 0.3 },
  montar(recursos) {
    const { tela, obra, medida, ruido } = prepararPassada(recursos);
    const fixos = { obra, medida, ...partir(medida[1]), dobraX: ruido(5, 5, 31), dobraY: ruido(5, 5, 37), brilho: ruido(14, 5, 41), grao: ruido(80, 2, 43) };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => desenhar({ ...fixos, s, solto: suave(0.7, 1, s) * (1 - suave(1.9, 3.5, s)), rachado: suave(0.65, 0.95, s), enchido: suave(1.8, 4.2, s) * 1.25 });
  },
};
