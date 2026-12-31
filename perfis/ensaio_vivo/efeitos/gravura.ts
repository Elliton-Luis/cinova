// A obra vira linhas de gravura antiga, que seguem o volume.
import { prepararPassada } from './base/passada.ts';
import { normalizar, ruido, suave } from './base/ruido.ts';
import { esticar } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const FONTE = `
uniform sampler2D obra, fina, volume, vizinhanca, grao, frente;
uniform vec2 medida;
uniform float avanco;
float linha(float fase, float espessura) { return clamp((espessura - abs(fract(fase) - 0.5) * 2.0) / 0.28 + 0.5, 0.0, 1.0); }
void main() {
  vec2 p = uv * medida;
  vec3 peso = vec3(0.299, 0.587, 0.114);
  float media = dot(texture(vizinhanca, uv).rgb, peso);
  float g = clamp((dot(texture(fina, uv).rgb, peso) - media) * 1.7 + mix(media, 0.55, 0.45), 0.0, 1.0);
  float re = dot(texture(volume, uv).rgb, peso);
  float sombra = 1.0 - g;
  float traco = max(
    linha((p.y + re * 46.0 + 9.0 * sin(p.x * 0.006)) / 6.2, clamp(sombra * 1.12 - 0.06, 0.0, 1.0)),
    linha((p.y * 0.62 + p.x * 0.78 - re * 30.0) / 6.6, clamp(sombra * 1.7 - 0.95, 0.0, 0.8)));
  vec3 papel = vec3(0.902, 0.847, 0.729) * (0.93 + 0.1 * texture(grao, uv).r);
  vec3 impresso = mix(papel, vec3(0.188, 0.149, 0.125), traco);
  float a = clamp((avanco - texture(frente, uv).r) / 0.09, 0.0, 1.0);
  cor = vec4(mix(texture(obra, uv).rgb, impresso, a) + vec3(0.29, 0.18, 0.04) * a * (1.0 - a) * 4.0, 1.0);
}`;

export const gravura: Efeito = {
  nome: 'gravura',
  diz: 'A ideia reduzida à essência.',
  frase: 'No fundo, toda ambição é uma linha só: querer mais.',
  pede: [],
  exemplo: 'efeito=gravura',
  segundos_minimos: 4,
  segundos_ideais: 4.6,
  som: { nome: 'caneta_papel', volume: 0.35 },
  camera: (escrita) => (escrita.length ? escrita : [{ x: 0.5, y: 0.45, zoom: 1.3 }, { x: 0.5, y: 0.45, zoom: 1.1 }]),
  montar(recursos) {
    const { tela, obra, medida, grade, campo, ruido: nuvem } = prepararPassada(recursos);
    const { largura, altura, imagem } = recursos;
    const borrar = (raio: number) => tela.textura(esticar(imagem, largura, altura, `blur(${raio}px)`));
    const n = ruido(grade.largura, grade.altura, 5, 5, 97);
    const frente = normalizar(n.map((v, i) => (i % grade.largura) / grade.largura + 0.22 * v));
    const fixos = { obra, medida, fina: borrar(2), volume: borrar(10), vizinhanca: borrar(40), grao: nuvem(40, 4, 98), frente: campo(frente) };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => desenhar({ ...fixos, avanco: suave(0.7, 4.3, s) * 1.12 });
  },
};
