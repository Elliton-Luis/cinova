// Os fios do fundo atravessam a obra, linha por linha, até formar a imagem nova.
import { prepararPassada } from './base/passada.ts';
import { suave } from './base/ruido.ts';
import type { Efeito } from './tipos.ts';

const FIO = 13;
const CHEIA_S = 2.6; // a trama cobre tudo aqui e fica à vista até começar a assentar
const ASSENTA_S = 4.4;
// Os fios vêm da imagem nova nos dois sentidos: a trama é de luz e sombra, não um xadrez de cores.
const FONTE = `
uniform sampler2D obra, fundo, fibra;
uniform vec2 medida;
uniform float urdido, linha, aperto;
float sorte(int n) { uint h = uint(n) * 2654435761u; return float((h >> 8) & 1023u) / 1023.0; }
// Um fio roliço: claro no meio, escuro na beira, e um vão antes do vizinho.
float rolo(float x) { return sqrt(max(0.0, 1.0 - pow(x / 0.86, 2.0))); }
void main() {
  vec2 p = uv * medida;
  ivec2 fio = ivec2(p / ${FIO}.0);
  vec2 d = fract(p / ${FIO}.0) * 2.0 - 1.0;
  float pelo = 0.86 + 0.28 * texture(fibra, uv).r;
  float emPe = rolo(d.x) * (0.85 + 0.3 * sorte(fio.x)) * pelo;
  float deitado = rolo(d.y) * (0.85 + 0.3 * sorte(fio.y + 511)) * pelo;
  bool porCima = (fio.x + fio.y) % 2 == 0;
  // Quem passa por cima clareia no meio; quem passa por baixo some na sombra das pontas.
  float cima = porCima ? emPe * (1.08 - 0.25 * d.y * d.y) : deitado * (1.08 - 0.25 * d.x * d.x);
  float baixo = porCima ? deitado * 0.45 : emPe * 0.45;
  float luz = max(cima, baixo);
  float ida = fio.y % 2 == 0 ? uv.x : 1.0 - uv.x;
  float passou = clamp((linha - float(fio.y) - ida) * 30.0, 0.0, 1.0);
  vec2 noFio = porCima ? vec2((float(fio.x) + 0.5) * ${FIO}.0, p.y) : vec2(p.x, (float(fio.y) + 0.5) * ${FIO}.0);
  vec3 nova = texture(fundo, mix(uv, noFio / medida, aperto * 0.8)).rgb;
  vec3 trama = nova * mix(1.0, 0.16 + 1.12 * luz, aperto);
  vec3 urdume = texture(obra, uv).rgb * mix(1.0, 0.45 + 0.65 * emPe, urdido);
  vec3 c = mix(urdume * (1.0 - 0.4 * passou * aperto), trama, passou);
  float resto = linha - float(fio.y) - ida;
  float lancadeira = exp(-pow(resto * medida.x / 60.0, 2.0)) * step(0.0, linha - float(fio.y)) * step(linha - float(fio.y), 1.0);
  cor = vec4(c + vec3(0.82, 0.59, 0.27) * lancadeira * aperto, 1.0);
}`;

export const tear: Efeito = {
  nome: 'tear',
  diz: 'Duas ideias se unem.',
  frase: 'Ambição e cuidado podem ser o mesmo tecido.',
  pede: [{ parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/atras.jpg" (a imagem que os fios formam)' }],
  exemplo: 'efeito=tear fundo_limpo="originais/imagens/atras.jpg"',
  segundos_minimos: 4,
  segundos_ideais: 5,
  som: { nome: 'papel_deslizando', volume: 0.35 },
  montar(recursos) {
    const { tela, obra, fundo, medida, ruido } = prepararPassada(recursos);
    const fixos = { obra, fundo: fundo!, medida, fibra: ruido(150, 2, 81) };
    const desenhar = tela.quadro(FONTE);
    const linhas = Math.ceil(medida[1] / FIO) + 1;
    // No fim a trama assenta, e a imagem nova fica lisa.
    return ({ s }) => desenhar({ ...fixos, urdido: suave(0.1, 0.6, s), linha: suave(0.5, CHEIA_S, s) * (linhas + 1), aperto: 1 - suave(ASSENTA_S, 5, s) });
  },
};
