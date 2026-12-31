// A pintura escorre como tinta grossa e revela o fundo, deixando gotas que descem atrás dela.
import { prepararPassada } from './base/passada.ts';
import { sorteio } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const GOTAS = 16;
const FIM_S = 4.6; // a última gota já saiu pela borda
const FONTE = `
uniform sampler2D obra, fundo, onda;
uniform vec2 medida;
uniform float centros[${GOTAS}], raios[${GOTAS}], cabecas[${GOTAS}], rastros[${GOTAS}];
uniform float massa, puxado;
float unir(float a, float b) {
  float h = clamp(0.5 + 0.5 * (b - a) / 34.0, 0.0, 1.0);
  return mix(b, a, h) - 34.0 * h * (1.0 - h);
}
// Distância até a tinta: negativa dentro dela. O rastro afina para cima, e a ponta é uma gota.
float tinta(vec2 p) {
  float ondulada = massa + (texture(onda, vec2(p.x / medida.x, 0.5)).r - 0.5) * 230.0 * puxado;
  float d = ondulada - p.y;
  for (int i = 0; i < ${GOTAS}; i++) {
    float alto = cabecas[i] - rastros[i];
    float h = clamp((p.y - alto) / rastros[i], 0.0, 1.0);
    float grosso = raios[i] * (mix(0.3, 0.72, h) + 0.28 * smoothstep(1.0 - 2.4 * raios[i] / rastros[i], 1.0, h));
    float torto = 7.0 * sin(p.y * 0.019 + float(i) * 2.3);
    d = unir(d, distance(p, vec2(centros[i] + torto * (1.0 - h), alto + h * rastros[i])) - grosso);
  }
  return d;
}
void main() {
  vec2 p = uv * medida;
  float d = tinta(p);
  vec2 normal = normalize(vec2(tinta(p + vec2(2.0, 0.0)) - d, tinta(p + vec2(0.0, 2.0)) - d) + 0.0001);
  float molhado = smoothstep(-150.0, -60.0, massa);
  float deslize = max(0.0, massa) * 0.55 + 40.0 * puxado;
  float balanco = 12.0 * sin(p.y * 0.022 + p.x * 0.017) * puxado;
  vec3 cheia = texture(obra, vec2(p.x + balanco, max(2.0, p.y - deslize)) / medida).rgb;
  float borda = (1.0 - smoothstep(0.0, 16.0, -d)) * molhado;
  float luz = clamp(dot(normal, normalize(vec2(-0.55, -0.83))), 0.0, 1.0);
  cheia *= 1.0 - 0.35 * borda * (1.0 - luz);
  cheia += borda * (vec3(0.42, 0.38, 0.32) * pow(luz, 3.0) + vec3(0.1, 0.08, 0.06));
  cheia += vec3(0.5) * exp(-pow((d + 7.0) / 2.5, 2.0)) * clamp(-normal.x, 0.0, 1.0) * molhado;
  float sombra = tinta(p - vec2(9.0, 14.0));
  vec3 atras = texture(fundo, uv).rgb * (1.0 - 0.5 * (1.0 - smoothstep(-8.0, 24.0, sombra)) * molhado);
  cor = vec4(mix(cheia, atras, smoothstep(-1.5, 1.5, d)), 1.0);
}`;

// Cada gota tem largura, comprimento, partida e velocidade próprias.
function sortearGotas(altura: number) {
  const sortear = sorteio(71);
  return Array.from({ length: GOTAS }, (_, i) => {
    const raio = 17 + sortear() ** 2 * 40;
    const rastro = 120 + sortear() * 320;
    const partida = 0.6 + sortear() * 1.1;
    const dura = Math.min(FIM_S - 0.1 - partida, 1.9 + sortear() * 1.6);
    return { x: (i + 0.1 + sortear() * 0.8) * (1280 / GOTAS), raio, rastro, partida, dura, caminho: altura + rastro + 2 * raio + 60 };
  });
}

export const derreter: Efeito = {
  nome: 'derreter',
  diz: 'Uma certeza se desmancha.',
  frase: 'A certeza de que subir basta escorre pela parede.',
  pede: [{ parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/atras.jpg" (o que a tinta revela)' }],
  exemplo: 'efeito=derreter fundo_limpo="originais/imagens/atras.jpg"',
  segundos_minimos: 4,
  segundos_ideais: FIM_S,
  som: { nome: 'riser_suave', volume: 0.25 },
  montar(recursos) {
    const { tela, obra, fundo, medida, ruido } = prepararPassada(recursos);
    const gotas = sortearGotas(medida[1]);
    const lista = (ler: (g: (typeof gotas)[number]) => number) => Float32Array.from(gotas, ler);
    const fixos = { obra, fundo: fundo!, medida, onda: ruido(9, 3, 73), centros: lista((g) => g.x), raios: lista((g) => g.raio), rastros: lista((g) => g.rastro) };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => {
      const andou = (partida: number, dura: number) => Math.min(1, Math.max(0, (s - partida) / dura));
      // A massa começa acima da borda, com folga para a onda não mostrar o fundo antes da hora.
      const massa = -150 + andou(0.6, 3.2) ** 1.7 * (medida[1] + 320);
      const cabecas = lista((g) => -g.raio - 60 + andou(g.partida, g.dura) ** 1.5 * g.caminho);
      desenhar({ ...fixos, massa, cabecas, puxado: andou(0.3, 1.6) });
    };
  },
};
