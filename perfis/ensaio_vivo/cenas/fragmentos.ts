// Pedaços irregulares de uma área: uma grade de triângulos com os vértices sorteados.
import { random } from 'remotion';

export type Vertice = [number, number];
export type Caixa = { x: number; y: number; largura: number; altura: number };

const DESORDEM = 0.8;

function listarTriangulos({ x, y, largura, altura }: Caixa, colunas: number, linhas: number, semente: string): Vertice[][] {
  const vertice = (i: number, j: number): Vertice => {
    const solto = (eixo: string, k: number, total: number, passo: number) =>
      k === 0 || k === total ? 0 : (random(`${semente}${eixo}${i},${j}`) - 0.5) * passo * DESORDEM;
    return [x + (largura * i) / colunas + solto('a', i, colunas, largura / colunas), y + (altura * j) / linhas + solto('b', j, linhas, altura / linhas)];
  };
  return Array.from({ length: colunas * linhas }, (_, n) => {
    const [i, j] = [n % colunas, Math.floor(n / colunas)];
    const [a, b, c, d] = [vertice(i, j), vertice(i + 1, j), vertice(i + 1, j + 1), vertice(i, j + 1)];
    return random(`${semente}d${i},${j}`) > 0.5 ? [[a, b, c], [a, c, d]] : [[a, b, d], [b, c, d]];
  }).flat();
}

const lado = ([ax, ay]: Vertice, [bx, by]: Vertice, [px, py]: Vertice) => (bx - ax) * (py - ay) - (by - ay) * (px - ax);

// Sutherland–Hodgman: a área é recortada pelas 3 arestas do triângulo.
function recortarPeloTriangulo(area: Vertice[], triangulo: Vertice[]): Vertice[] {
  const sentido = Math.sign(lado(triangulo[0], triangulo[1], triangulo[2]));
  return triangulo.reduce((forma, de, i) => {
    const ate = triangulo[(i + 1) % 3];
    return forma.flatMap((p, k) => {
      const q = forma[(k + 1) % forma.length];
      const [dp, dq] = [lado(de, ate, p) * sentido, lado(de, ate, q) * sentido];
      const corte: Vertice[] = (dp >= 0) === (dq >= 0) ? [] : [[p[0] + ((q[0] - p[0]) * dp) / (dp - dq), p[1] + ((q[1] - p[1]) * dp) / (dp - dq)]];
      return dp >= 0 ? [p, ...corte] : corte;
    });
  }, area);
}

export function medirCaixa(area: Vertice[]): Caixa {
  const xs = area.map((p) => p[0]);
  const ys = area.map((p) => p[1]);
  const [x, y] = [Math.min(...xs), Math.min(...ys)];
  return { x, y, largura: Math.max(...xs) - x, altura: Math.max(...ys) - y };
}

export function partirArea(area: Vertice[], colunas: number, linhas: number, semente: string): Vertice[][] {
  return listarTriangulos(medirCaixa(area), colunas, linhas, semente)
    .map((triangulo) => recortarPeloTriangulo(area, triangulo))
    .filter((forma) => forma.length >= 3);
}
