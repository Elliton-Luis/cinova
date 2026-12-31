// Tinta escura toma a obra, e o fundo nasce dentro dela.
import { prepararPassada } from './base/passada.ts';
import { equalizar, ruido, suave } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const GOTAS = [{ x: 0.45, y: 0.35, atraso: 0 }, { x: 0.72, y: 0.6, atraso: 0.35 }, { x: 0.22, y: 0.7, atraso: 0.6 }];
// Atraso do fundo atrás da tinta: a tela escurece quase toda, e só por um instante.
const FAIXA_DE_TINTA = 0.9;
const FONTE = `
uniform sampler2D obra, fundo, frente, veio;
uniform float avanco;
void main() {
  float t = texture(frente, uv).r;
  float tinta = pow(clamp((avanco - t) / 0.12, 0.0, 1.0), 0.8);
  float novo = smoothstep(0.0, 1.0, clamp((avanco - ${FAIXA_DE_TINTA} - t) / 0.2, 0.0, 1.0));
  vec3 escuro = vec3(0.047, 0.059, 0.086) * (1.0 + 0.9 * texture(veio, uv).r);
  vec3 c = mix(texture(obra, uv).rgb, escuro, tinta);
  cor = vec4(mix(c, texture(fundo, uv).rgb, novo), 1.0);
}`;

function montarFrente(largura: number, altura: number): Float32Array {
  const [n, f, dx, dy] = [[4, 6, 51], [18, 5, 52], [3, 5, 53], [3, 5, 54]].map(([c, o, semente]) => ruido(largura, altura, c, o, semente));
  const campo = n.map((v, i) => {
    const x = (i % largura) / largura + (dx[i] - 0.5) * 0.2;
    const y = (Math.floor(i / largura) + (dy[i] - 0.5) * largura * 0.2) / altura;
    const gota = Math.min(...GOTAS.map((g) => g.atraso + Math.hypot(x - g.x, ((y - g.y) * altura) / largura) * 2.3));
    return gota + v * 0.75 + f[i] * 0.22;
  });
  return equalizar(campo);
}

export const tinta: Efeito = {
  nome: 'tinta',
  diz: 'A dúvida toma conta.',
  frase: 'E então a dúvida escurece o que a ambição tinha como certo.',
  pede: [{ parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/atras.jpg" (o que nasce dentro da tinta)' }],
  exemplo: 'efeito=tinta fundo_limpo="originais/imagens/atras.jpg"',
  segundos_minimos: 4,
  segundos_ideais: 4.6,
  som: { nome: 'whoosh_grave', volume: 0.35 },
  montar(recursos) {
    const { tela, obra, fundo, grade, campo, ruido: nuvem } = prepararPassada(recursos);
    const fixos = { obra, fundo: fundo!, frente: campo(montarFrente(grade.largura, grade.altura)), veio: nuvem(18, 5, 55) };
    const desenhar = tela.quadro(FONTE);
    return ({ s }) => desenhar({ ...fixos, avanco: suave(0.3, 4.6, s) * (1.05 + FAIXA_DE_TINTA + 0.2) });
  },
};
