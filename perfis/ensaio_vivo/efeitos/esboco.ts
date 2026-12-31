// O desenho se risca sobre papel antigo e depois ganha a cor da obra.
import { criarTelaGl } from './base/gl.ts';
import { normalizar, ruido, suave } from './base/ruido.ts';
import { esticar } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const FONTE = `
uniform sampler2D obra, borrada, riscar, pintar, grao;
uniform float traco, tinta;
void main() {
  vec3 pintura = texture(obra, uv).rgb;
  vec3 peso = vec3(0.299, 0.587, 0.114);
  float divisao = clamp(dot(pintura, peso) / (dot(texture(borrada, uv).rgb, peso) + 0.004), 0.0, 1.0);
  float claro = clamp((divisao - 0.62) / 0.36, 0.0, 1.0);
  vec3 papel = vec3(0.886, 0.816, 0.69) * (0.93 + 0.1 * texture(grao, uv).r);
  vec3 desenho = mix(vec3(0.259, 0.188, 0.149), papel, claro);
  float a = clamp((traco - texture(riscar, uv).r) / 0.1, 0.0, 1.0);
  float b = clamp((tinta - texture(pintar, uv).r) / 0.13, 0.0, 1.0);
  vec3 c = mix(mix(papel, desenho, a), pintura, b) * (1.0 - b * (1.0 - b) * 0.64);
  cor = vec4(c, 1.0);
}`;

export const esboco: Efeito = {
  nome: 'esboco',
  diz: 'Uma ideia nasce como rascunho e ganha vida.',
  frase: 'Toda ambição começa num rascunho.',
  pede: [],
  exemplo: 'efeito=esboco',
  segundos_minimos: 3.5,
  segundos_ideais: 4.8,
  som: { nome: 'lapis', volume: 0.35, duracao_s: 2.4 },
  montar({ canvas, largura, altura, imagem }) {
    const tela = criarTelaGl(canvas);
    const obra = esticar(imagem, largura, altura);
    const [w, h] = [Math.round(obra.width / 2), Math.round(obra.height / 2)];
    const n = ruido(w, h, 7, 6, 13);
    const ponto = (i: number) => [(i % w) / w, Math.floor(i / w) / h];
    const riscar = normalizar(n.map((v, i) => ponto(i)[0] * 0.7 + v * 0.3));
    const pintar = normalizar(n.map((v, i) => Math.hypot(ponto(i)[0] - 0.5, ponto(i)[1] - 0.55) * 0.9 + v * 0.45));
    const texturas = {
      obra: tela.textura(obra),
      borrada: tela.textura(esticar(obra, obra.width, obra.height, 'blur(7px)')),
      riscar: tela.campo(riscar, w, h),
      pintar: tela.campo(pintar, w, h),
      grao: tela.campo(ruido(w, h, 40, 4, 17), w, h),
    };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => desenhar({ ...texturas, traco: suave(0.2, 2.4, s) * 1.15, tinta: suave(2.2, 4.8, s) * 1.2 });
  },
};
