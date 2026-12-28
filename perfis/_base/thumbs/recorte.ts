// Tira o fundo claro de uma foto de objeto: some o que é da cor da borda e está ligado a ela.
import { alterarPixels, ALTURA, type Pincel } from './pincel.ts';

const LUZ_MINIMA_DO_FUNDO = 150;
const DIFERENCA_MAXIMA = 55;
// Passagens mais estreitas que o dobro disto não deixam o recorte entrar no objeto.
const FOLGA = 4;
const PASSOS_DE_VOLTA = 12;
const MENOR_ILHA = 250; // em pixels
const BEIRADA = 16;
const ESFUMAR = 60;

type Cor = number[];

function medirCorDaBorda(p: Uint8ClampedArray, indices: number[]): Cor {
  return [0, 1, 2].map((k) => indices.map((i) => p[i + k]).sort((a, b) => a - b)[Math.floor(indices.length / 2)]);
}

function listarBorda(largura: number): number[] {
  const colunas = Array.from({ length: largura }, (_, x) => [x, (ALTURA - 1) * largura + x]);
  const linhas = Array.from({ length: ALTURA }, (_, y) => [y * largura, y * largura + largura - 1]);
  return [...colunas, ...linhas].flat();
}

// Só fica marcado o ponto com todos os vizinhos a até FOLGA pixels marcados.
function encolher(marcas: Uint8Array, largura: number): Uint8Array {
  const passar = (origem: Uint8Array, passo: number, limite: (i: number) => [number, number]) =>
    origem.map((_, i) => {
      const [inicio, fim] = limite(i);
      for (let j = Math.max(inicio, i - FOLGA * passo); j <= Math.min(fim, i + FOLGA * passo); j += passo) {
        if (!origem[j]) return 0;
      }
      return 1;
    });
  const deitado = passar(marcas, 1, (i) => [i - (i % largura), i - (i % largura) + largura - 1]);
  return passar(deitado, largura, (i) => [i % largura, marcas.length - largura + (i % largura)]);
}

function listarVizinhos(i: number, largura: number, total: number): number[] {
  const x = i % largura;
  return [x > 0 ? i - 1 : -1, x < largura - 1 ? i + 1 : -1, i - largura, i + largura].filter((v) => v >= 0 && v < total);
}

// Devolve a região ligada às sementes, só por pontos livres.
function inundar(livre: Uint8Array, largura: number, sementes: number[]): Uint8Array {
  const visto = new Uint8Array(livre.length);
  const fila = sementes.slice();
  while (fila.length) {
    const i = fila.pop()!;
    if (visto[i] || !livre[i]) continue;
    visto[i] = 1;
    fila.push(...listarVizinhos(i, largura, livre.length));
  }
  return visto;
}

// A área visitada volta a crescer, um pixel por vez e só sobre fundo: a borda segue o objeto.
function crescer(visto: Uint8Array, fundo: Uint8Array, largura: number): void {
  let frente = Array.from(visto.keys()).filter((i) => visto[i]);
  for (let passo = 0; passo < PASSOS_DE_VOLTA && frente.length; passo++) {
    const nova: number[] = [];
    for (const i of frente) {
      for (const v of listarVizinhos(i, largura, visto.length)) {
        if (!visto[v] && fundo[v]) {
          visto[v] = 1;
          nova.push(v);
        }
      }
    }
    frente = nova;
  }
}

// Pontos soltos do papel: ilhas pequenas que sobram no meio do fundo.
function apagarIlhas(visto: Uint8Array, largura: number): void {
  const contado = new Uint8Array(visto.length);
  for (let semente = 0; semente < visto.length; semente++) {
    if (visto[semente] || contado[semente]) continue;
    const ilha = [semente];
    contado[semente] = 1;
    for (let k = 0; k < ilha.length; k++) {
      for (const v of listarVizinhos(ilha[k], largura, visto.length)) {
        if (!visto[v] && !contado[v]) {
          contado[v] = 1;
          ilha.push(v);
        }
      }
    }
    if (ilha.length < MENOR_ILHA) for (const i of ilha) visto[i] = 1;
  }
}

// 0 na beirada de cima e de baixo, 1 a partir de ESFUMAR pixels: some a borda da digitalização.
function medirPresenca(y: number): number {
  const t = Math.min(1, Math.max(0, (Math.min(y, ALTURA - 1 - y) - BEIRADA) / ESFUMAR));
  return t * t * (3 - 2 * t);
}

// Foto de fundo escuro fica como está.
export function recortarFundoClaro(tela: Pincel, inicio: number, largura: number): void {
  const recorte = tela.getImageData(inicio, 0, largura, ALTURA);
  const p = recorte.data;
  const borda = listarBorda(largura);
  const cor = medirCorDaBorda(p, borda.map((i) => i * 4));
  if (cor[0] * 0.3 + cor[1] * 0.59 + cor[2] * 0.11 < LUZ_MINIMA_DO_FUNDO) return;
  const fundo = new Uint8Array(largura * ALTURA).map((_, i) =>
    Number(Math.hypot(p[i * 4] - cor[0], p[i * 4 + 1] - cor[1], p[i * 4 + 2] - cor[2]) < DIFERENCA_MAXIMA),
  );
  const visto = inundar(encolher(fundo, largura), largura, borda);
  crescer(visto, fundo, largura);
  apagarIlhas(visto, largura);
  alterarPixels(tela, (todos) => {
    for (let i = 0; i < visto.length; i++) {
      const y = Math.floor(i / largura);
      todos[(y * tela.canvas.width + inicio + (i % largura)) * 4 + 3] *= visto[i] ? 0 : medirPresenca(y);
    }
  });
}
