// A obra fica no escuro, uma luz quente percorre os pontos e, no fim, clareia tudo.
import { lerPontoNoTempo } from '../cenas/camera.ts';
import type { PontoDeCamera } from '../parametros.ts';
import { criarTelaGl } from './base/gl.ts';
import { suave } from './base/ruido.ts';
import { esticar } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const CAMINHO_PADRAO: PontoDeCamera[] = [
  { x: 0.8, y: 0.3, zoom: 1.15 }, { x: 0.66, y: 0.62, zoom: 1.15 }, { x: 0.36, y: 0.68, zoom: 1.15 }, { x: 0.26, y: 0.48, zoom: 1.15 },
];
const RAIO = 0.117; // fração da largura da pintura
const MARGEM_DA_LUZ = 0.12; // fração da pintura entre a chama e a borda
const FONTE = `
uniform sampler2D obra;
uniform vec2 luz, tela;
uniform float raio, aceso;
void main() {
  vec3 g = texture(obra, uv).rgb * vec3(1.0, 0.84, 0.62);
  float d = distance(uv * tela, luz);
  float l = clamp(exp(-pow(d / raio, 2.0) * 1.1), 0.0, 1.0);
  vec3 naLuz = g * (0.025 + 0.98 * l) + vec3(0.243, 0.149, 0.047) * l * 0.35;
  cor = vec4(mix(naLuz, texture(obra, uv).rgb, aceso), 1.0);
}`;

// Um ponto junto à borda da pintura deixaria a chama cortada: ela para antes.
const recuar = (v: number) => Math.min(1 - MARGEM_DA_LUZ, Math.max(MARGEM_DA_LUZ, v));
const caminho = (escrita: PontoDeCamera[]): PontoDeCamera[] =>
  (escrita.length > 1 ? escrita : CAMINHO_PADRAO).map(({ x, y }) => ({ x: recuar(x), y: recuar(y), zoom: 1.15 }));

export const lanterna: Efeito = {
  nome: 'lanterna',
  diz: 'Procurar no escuro, até tudo ficar claro.',
  frase: 'Procure onde a sua ambição começou.',
  pede: [],
  exemplo: 'efeito=lanterna',
  segundos_minimos: 3.5,
  segundos_ideais: 5,
  som: { nome: 'riser_suave', volume: 0.25 },
  // A luz anda junto com a câmera: assim ela fica sempre dentro da tela, em qualquer formato.
  camera: caminho,
  montar({ canvas, largura, altura, imagem, camera }) {
    const tela = criarTelaGl(canvas);
    const obra = tela.textura(esticar(imagem, largura, altura));
    const clarear = tela.quadro(FONTE);
    const pontos = caminho(camera);
    return ({ s, u, cena = u }) => {
      const { x, y } = lerPontoNoTempo(pontos, cena);
      const chama = 1 + 0.05 * Math.sin(s * 17) + 0.04 * Math.sin(s * 29);
      const raio = largura * (RAIO + 1.2 * suave(3.6, 5, s)) * chama;
      // No fim a chama vira luz do dia: a obra aparece com as cores dela.
      clarear({ obra, raio, aceso: suave(3.8, 4.8, s), tela: [largura, altura], luz: [x * largura + 12 * Math.sin(s * 3.1), y * altura + 10 * Math.cos(s * 2.3)] });
    };
  },
};
