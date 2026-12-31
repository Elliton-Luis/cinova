// Contraste medido no quadro: a cor do texto contra os pontos do fundo, com o texto apagado.
import assert from 'node:assert/strict';
import { type Caixa, roteiroEmTela, tela, type Tela, type Texto } from './auditoria_de_teste.ts';

export type Cor = [number, number, number];
const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
export const luminancia = ([r, g, b]: Cor) => 0.2126 * linear(r) + 0.7152 * linear(g) + 0.0722 * linear(b);
const razao = (a: Cor, b: Cor) => {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
};

/** Os pontos do quadro dentro de uma caixa dada em pontos da composição. */
export function pontos(t: Tela, c: Caixa): Cor[] {
  const saida: Cor[] = [];
  const [x0, x1] = [Math.max(0, Math.floor(c.x / 4)), Math.min(t.largura, Math.ceil((c.x + c.l) / 4))];
  const [y0, y1] = [Math.max(0, Math.floor(c.y / 4)), Math.min(t.altura, Math.ceil((c.y + c.a) / 4))];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * t.largura + x) * 3;
      saida.push([t.rgb[i], t.rgb[i + 1], t.rgb[i + 2]]);
    }
  }
  return saida;
}

/** O contraste que 95 % do fundo de cada texto alcança, com a cor e a opacidade do texto. */
export async function conferirContraste(linha: string, formato: string): Promise<void> {
  const tl = roteiroEmTela(linha, formato);
  const [com, sem] = [await tela(tl, tl.duracao - 2), await tela(tl, tl.duracao - 2, true)];
  assert.ok(com.textos.length > 0);
  conferirContrasteDosTextos(com.textos, sem);
}

/** O mesmo, para textos já medidos; `sem` é o mesmo quadro com o texto apagado. */
export function conferirContrasteDosTextos(textos: Texto[], sem: Tela): void {
  for (const x of textos) {
    const [r, g, b, alfa = 1] = (x.cor.match(/[\d.]+/g) ?? []).map(Number);
    const forca = alfa * x.opacidade;
    const medidas = x.caixas.flatMap((c) => pontos(sem, c)).map((fundo) => {
      const texto = [r, g, b].map((v, i) => v * forca + fundo[i] * (1 - forca)) as Cor;
      return razao(texto, fundo);
    }).sort((a, z) => a - z);
    const pior = medidas[Math.floor(medidas.length * 0.05)];
    assert.ok(pior >= 4.5, `"${x.texto}" (${x.cor}, opacidade ${x.opacidade}): contraste ${pior.toFixed(2)}`);
  }
}

/** Fração dos pontos longe da cor mais comum: desenho em cima do lugar do aviso. */
export function manchado(cores: Cor[]): number {
  const meio = [0, 1, 2].map((c) => cores.map((p) => p[c]).sort((a, b) => a - b)[Math.floor(cores.length / 2)]);
  return cores.filter((p) => p.some((v, c) => Math.abs(v - meio[c]) > 40)).length / cores.length;
}
