// T39 comp. 3: a escolha do selo pela cor do canto da thumb já desenhada.
import { umaVezNaFila, type Pixel } from './thumbs_de_teste.ts';
import { AZUL, MAGENTA, VERDE, caixa, criarRaiz, gerarOkNaRaiz, linha, liso, rgbDe, type Raiz } from './thumbs_selo_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const CORES: Record<string, Pixel> = {
  verde: (r, g, b) => g > 140 && r < 90 && b < 90,
  azul: (r, g, b) => b > 160 && r < 90 && g < 90,
  magenta: (r, g, b) => r > 160 && b > 160 && g < 90,
  branco: (r, g, b) => r > 215 && g > 215 && b > 215,
};

/** A cor que enche o miolo do canto do selo. */
function corDoSelo(arquivo: string, direita = false): string {
  const rgb = rgbDe(arquivo);
  const x0 = direita ? 40 : 1152;
  const contagem = Object.fromEntries(Object.keys(CORES).map((c) => [c, 0]));
  for (let y = 40; y < 128; y++) {
    for (let x = x0; x < x0 + 88; x++) {
      const i = (y * 1280 + x) * 3;
      for (const [cor, vale] of Object.entries(CORES)) if (vale(rgb[i], rgb[i + 1], rgb[i + 2])) contagem[cor]++;
    }
  }
  return Object.entries(contagem).filter(([, n]) => n > 0.9 * 88 * 88).map(([c]) => c).join('+') || 'nenhum';
}

const DOIS = { 'b_azul.png': liso(AZUL), 'a_verde.png': liso(VERDE) };
const tela = (cor: string) => liso(cor, '1280x720');
/** Listras de `altura` px a cada 50: a parte da cor é altura/50 em qualquer canto. */
const listras = (fundo: string, cor: string, altura: number) =>
  `${tela(fundo)},${Array.from({ length: 15 }, (_, i) => caixa(0, i * 50, 1280, altura, cor)).join(',')}`;

function cenario(selos: Record<string, string>, montar: (raiz: Raiz) => string[]) {
  const raiz = criarRaiz(selos);
  const linhas = montar(raiz);
  return umaVezNaFila(() => gerarOkNaRaiz(raiz, linhas));
}

const alternados = cenario(DOIS, (r) => {
  const neutra = r.obra('neutra', tela('0x808080'));
  return [linha(1, neutra), linha(2, neutra), linha(3, neutra)];
});
// 10/50 = 20% passa do limite; 4/50 = 8% não passa.
const limite = cenario(DOIS, (r) => [
  linha(1, r.obra('verde20', listras('0x808080', VERDE, 10))),
  linha(2, r.obra('azul20', listras('0x808080', AZUL, 10))),
  linha(3, r.obra('verde8', listras('0x808080', VERDE, 4))),
]);
// Depois do contraste de 1,1: matiz 137 (a 17° do verde), 218 (a 22° do azul) e 148 (a 28° do verde).
const matiz = cenario(DOIS, (r) => [
  linha(1, r.obra('h140', tela('0x00C843'))),
  linha(2, r.obra('h220', tela('0x0048C8'))),
  linha(3, r.obra('h150', tela('0x00C864'))),
]);
const metades = cenario(DOIS, (r) => {
  const apagada = r.obra('apagada', tela('0x80A080'));
  const partida = r.obra('partida', `${tela(VERDE)},${caixa(640, 0, 640, 720, AZUL)}`);
  return [linha(1, apagada), linha(2, partida, 'lado=direita'), linha(3, r.obra('verde_escuro', tela('0x002800')))];
});
const nenhumServe = cenario(DOIS, (r) => {
  const maisVerde = r.obra('mais_verde', listras(AZUL, VERDE, 35));
  return [linha(1, maisVerde), linha(2, r.obra('mais_azul', listras(VERDE, AZUL, 35))), linha(3, maisVerde)];
});
const quatro = cenario(
  { 'd_branco.png': liso('white'), 'c_magenta.png': liso(MAGENTA), ...DOIS },
  (r) => {
    const verde = r.obra('verde', tela(VERDE));
    return [linha(1, verde), linha(2, verde), linha(3, verde)];
  },
);
// a: 75% branco e 25% verde -> verde. b: 60% azul e 40% magenta -> azul.
const misturados = cenario(
  {
    'a_misto.png': `${liso('white')},${caixa(0, 192, 256, 64, VERDE)}`,
    'b_misto.png': `${liso(AZUL)},${caixa(0, 154, 256, 102, MAGENTA)}`,
  },
  (r) => [linha(1, r.obra('verde', tela(VERDE))), linha(2, r.obra('azul', tela(AZUL)))],
);

describe('T39 comp. 3: a escolha do selo', { concurrency: true }, () => {
  test('3c: com os dois servindo, alternam pelo número da thumb, em ordem de nome', async () => {
    const g = await alternados();

    assert.deepEqual([1, 2, 3].map((n) => corDoSelo(g.jpg(n))), ['verde', 'azul', 'verde']);
  });

  test('3c: 20% do canto na cor do selo o recusa, e 8% não', async () => {
    const g = await limite();

    assert.deepEqual([1, 2, 3].map((n) => corDoSelo(g.jpg(n))), ['azul', 'verde', 'verde']);
  });

  test('3b: matiz a até 25° da cor do selo conta, e além disso não', async () => {
    const g = await matiz();

    assert.equal(corDoSelo(g.jpg(1)), 'azul', 'matiz a 17° do verde devia contar');
    assert.equal(corDoSelo(g.jpg(2)), 'verde', 'matiz a 22° do azul devia contar');
    assert.equal(corDoSelo(g.jpg(3)), 'verde', 'matiz a 28° do verde não devia contar');
  });

  test('3a e 3b: pixel com pouca saturação ou pouco brilho não é vivo', async () => {
    const g = await metades();

    assert.equal(corDoSelo(g.jpg(1)), 'verde', 'verde apagado contou');
    assert.equal(corDoSelo(g.jpg(3)), 'verde', 'verde escuro contou');
  });

  test('3b: mede o canto em que o selo vai, na thumb desenhada', async () => {
    const g = await metades();

    // O alto à esquerda é verde; o alto à direita é azul.
    assert.equal(corDoSelo(g.jpg(2), true), 'azul');
  });

  test('3d: se nenhum serve, vale o de menor parte, seja qual for o número', async () => {
    const g = await nenhumServe();

    assert.deepEqual([1, 2, 3].map((n) => corDoSelo(g.jpg(n))), ['azul', 'verde', 'azul']);
  });

  test('3c: a posição conta só os que servem, e um selo branco sempre serve', async () => {
    const g = await quatro();

    assert.deepEqual([1, 2, 3].map((n) => corDoSelo(g.jpg(n))), ['azul', 'magenta', 'branco']);
  });

  test('3a: a cor do selo é o matiz mais comum entre os pixels vivos dele', async () => {
    const g = await misturados();
    const em = (n: number) => {
      const rgb = rgbDe(g.jpg(n));
      return (y: number) => [...rgb.subarray((y * 1280 + 1196) * 3, (y * 1280 + 1196) * 3 + 3)] as [number, number, number];
    };

    // Obra verde: sai o b (em cima azul). Obra azul: sai o a (em cima branco, embaixo verde).
    assert.ok(CORES.azul(...em(1)(50)), `thumb_1: ${em(1)(50)}`);
    assert.ok(CORES.branco(...em(2)(50)) && CORES.verde(...em(2)(130)), `thumb_2: ${em(2)(50)} / ${em(2)(130)}`);
  });
});
