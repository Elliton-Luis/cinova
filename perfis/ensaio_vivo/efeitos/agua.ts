// Uma gota cai, os anéis se abrem, e o fundo aparece dentro deles.
import { prepararPassada } from './base/passada.ts';
import { suave } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const QUEDA_S = 0.7;
const PIXELS_POR_SEGUNDO = 300;
const CHEGADA_S = 4.3; // depois da queda: quando o anel já passou pelos 4 cantos
// Faixa do anel, da borda irregular e da transição, além da distância até o canto.
const FOLGA_DO_ANEL = 360;
const FONTE = `
uniform sampler2D obra, fundo, borda;
uniform vec2 medida;
uniform float s, raio, forca, queda;
void main() {
  vec2 p = uv * medida, meio = medida * vec2(0.5, 0.6);
  vec2 v = (p - meio) * vec2(1.0, 1.7);
  float d = length(v);
  float frente = d - raio;
  float env = exp(-pow(frente / 150.0, 2.0)) * step(frente, 60.0) * forca;
  float onda = sin(frente * 0.075) * env;
  vec2 dir = v / (d + 1.0);
  vec2 q = (p + dir * onda * 24.0 + vec2(0.0, 1.5 * sin(p.y * 0.05 + s * 3.0) * step(1.0, raio))) / medida;
  float novo = smoothstep(0.0, 1.0, clamp((raio * 1.02 - 140.0 - d - texture(borda, uv).r * 50.0) / 170.0, 0.0, 1.0));
  vec3 c = mix(texture(obra, q).rgb, texture(fundo, q).rgb, novo);
  c *= 1.0 + 0.3 * onda * dir.y;
  c += vec3(0.24, 0.26, 0.27) * clamp(cos(frente * 0.075) * env - 0.55, 0.0, 1.0);
  if (queda < 1.0) {
    vec2 g = (p - vec2(meio.x, mix(-30.0, meio.y, queda * queda))) / vec2(7.0, 15.0);
    float gota = 1.0 - smoothstep(0.7, 1.0, length(g));
    c = mix(c, c * 0.7 + vec3(0.45, 0.5, 0.55) + 0.4 * clamp(-g.x - g.y, 0.0, 1.0), gota);
  }
  cor = vec4(c, 1.0);
}`;

export const agua: Efeito = {
  nome: 'agua',
  diz: 'O que se via não era tudo.',
  frase: 'Debaixo da ambição havia outra coisa.',
  pede: [{ parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/atras.jpg" (o que aparece dentro dos anéis)' }],
  exemplo: 'efeito=agua fundo_limpo="originais/imagens/atras.jpg"',
  segundos_minimos: 4,
  segundos_ideais: 5.2,
  som: { nome: 'gota', volume: 0.5 },
  montar(recursos) {
    const { tela, obra, fundo, medida, ruido } = prepararPassada(recursos);
    const fixos = { obra, fundo: fundo!, medida, borda: ruido(3, 5, 61) };
    const desenhar = tela.quadro(FONTE);
    // Obra alta tem o canto mais longe: o anel anda mais depressa para chegar lá.
    const canto = Math.hypot(medida[0] * 0.5, medida[1] * 0.6 * 1.7);
    const velocidade = Math.max(PIXELS_POR_SEGUNDO, (canto + FOLGA_DO_ANEL) / 1.02 / CHEGADA_S);
    return ({ s }) => {
      const u = Math.max(0, s - QUEDA_S);
      const forca = Math.min(1, u * 3) * (1 - 0.75 * suave(2.5, 5, s));
      desenhar({ ...fixos, s, forca, raio: u * velocidade, queda: s / QUEDA_S });
    };
  },
};
