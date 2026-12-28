// T10 comp. 2 e 3: as palavras da cena e o quadro em que cada elemento entra.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FalaTimeline, PalavraAlinhada } from '../engine/contratos.ts';
import {
  calcularEntradaDaFrase, calcularEntradaDosElementos, listarPalavrasDaCena, normalizarPalavra,
} from '../engine/roteiro/tempo_dos_elementos.ts';

// 10 s a 24 fps: começo até o quadro 7 (0,3 s), limite no quadro 223 (0,7 s antes do fim), 60 % = 144.
const TEMPO = { duracao: 240, fps: 24 };
const CENA = { inicio: 100, duracao: 100 };

const fala = (inicio: number, texto: string, palavras?: PalavraAlinhada[], duracao = 40): FalaTimeline => ({
  id: `f${inicio}`, arquivo: 'voz.wav', quem: 'narrador', texto, inicio, duracao,
  ...(palavras ? { palavras } : {}),
});
const ditas = (...pares: [string, number][]) => pares.map(([texto, inicio]) => ({ texto, inicio, fim: inicio + 5 }));
const resumo = (lista: { texto: string; inicio: number; fim: number }[]) =>
  lista.map((p) => [normalizarPalavra(p.texto), p.inicio, p.fim]);
const inicios = (texto: string, palavras: ReturnType<typeof ditas>, tempo = TEMPO) =>
  calcularEntradaDaFrase(texto, palavras, tempo).map((p) => p.inicio);
const entradas = (
  elementos: Parameters<typeof calcularEntradaDosElementos>[0], palavras: ReturnType<typeof ditas>, tempo = TEMPO,
) => calcularEntradaDosElementos(elementos, palavras, tempo);
const crescente = (v: number[]) => v.every((x, i) => i === 0 || x >= v[i - 1]);

test('T10 comp. 3: a comparacao ignora maiuscula, acento e pontuacao', () => {
  assert.equal(normalizarPalavra('“AÇÃO!”'), 'acao');
  assert.equal(normalizarPalavra('história,'), normalizarPalavra('Historia'));
  assert.equal(normalizarPalavra('...'), '');
});

test('T10 comp. 2: as palavras saem em quadros contados do comeco da cena', () => {
  const r = listarPalavrasDaCena([fala(110, 'Um muro', [[0, 10], [12, 20]])], CENA);

  assert.deepEqual(resumo(r), [['um', 10, 20], ['muro', 22, 30]]);
});

test('T10 comp. 2: varias falas na mesma cena saem juntas e em ordem, sem as das outras cenas', () => {
  const falas = [
    fala(10, 'Antes', [[0, 10]]), fala(105, 'Um', [[0, 10]]),
    fala(150, 'muro', [[0, 10]]), fala(200, 'Depois', [[0, 10]]),
  ];

  assert.deepEqual(resumo(listarPalavrasDaCena(falas, CENA)), [['um', 5, 15], ['muro', 50, 60]]);
});

test('T10 comp. 2: da fala que comeca antes da cena so ficam as palavras que ainda soam nela', () => {
  const r = listarPalavrasDaCena([fala(90, 'Um muro', [[0, 8], [12, 20]])], CENA);

  assert.deepEqual(resumo(r), [['muro', 2, 10]]);
});

test('T10 comp. 2: sem fala ou sem tempo de palavras a lista e vazia', async (t) => {
  const casos: [string, FalaTimeline[]][] = [
    ['sem fala', []],
    ['fala sem palavras', [fala(110, 'Um muro')]],
    ['lista de tempos vazia', [fala(110, 'Um muro', [])]],
    ['so tempos nulos', [fala(110, 'Um muro', [null, null])]],
  ];
  for (const [nome, falas] of casos) {
    await t.test(nome, () => assert.deepEqual(listarPalavrasDaCena(falas, CENA), []));
  }
});

test('T10 comp. 2: palavra nula no alinhamento nao desloca as palavras alinhadas', () => {
  const r = resumo(listarPalavrasDaCena([fala(100, 'Um grande muro', [[0, 10], null, [20, 30]])], CENA));

  assert.deepEqual(r.filter((p) => p[0] !== 'grande'), [['um', 0, 10], ['muro', 20, 30]]);
  assert.ok(r.every((p) => (p[1] as number) >= 0 && (p[2] as number) <= 30));
});

test('T10 comp. 3a: cada palavra da frase entra quando e dita', () => {
  const r = calcularEntradaDaFrase('A AÇÃO, enfim.', ditas(['a', 12], ['acao', 30], ['enfim', 55]), TEMPO);

  assert.deepEqual(r.map((p) => p.inicio), [12, 30, 55]);
  assert.deepEqual(r.map((p) => p.texto), ['A', 'AÇÃO,', 'enfim.']);
});

test('T10 comp. 3a: palavra repetida segue a ordem da fala', () => {
  assert.deepEqual(inicios('nada muda nada', ditas(['nada', 10], ['muda', 30], ['nada', 50])), [10, 30, 50]);
});

test('T10 comp. 3a: palavra nao dita entra com a anterior dita, e antes da primeira dita entra com ela', () => {
  const r = inicios('Todo grande poder teme', ditas(['algo', 5], ['grande', 30], ['teme', 60]));

  assert.deepEqual(r, [30, 30, 30, 60]);
});

test('T10 comp. 3d: sem fala a frase entra em ordem nos primeiros 60 % da cena', () => {
  const r = inicios('um muro muito alto', []);

  assert.equal(r.length, 4);
  assert.ok(crescente(r) && r[0] >= 0 && r[3] <= 144 && r[3] > r[0], `${r}`);
});

test('T10 comp. 3e: palavra dita no fim da cena entra ate 0,7 s antes do fim', () => {
  const [ultima] = inicios('fim', ditas(['fim', 238]));

  assert.equal(ultima, 223);
});

test('T10 comp. 3: frase vazia da lista vazia e frase so de pontuacao nao quebra', () => {
  assert.deepEqual(calcularEntradaDaFrase('', ditas(['um', 10]), TEMPO), []);
  const r = inicios('— ... !', ditas(['um', 10]));
  assert.ok(r.every((q) => q >= 0 && q <= 223), `${r}`);
});

test('T10 comp. 3b: o elemento entra na primeira vez em que a fala diz a palavra de 4 letras ou mais', () => {
  const palavras = ditas(['o', 10], ['fim', 20], ['História', 40], ['historia', 90]);

  assert.deepEqual(entradas([{ texto: 'O fim da história' }], palavras), [40]);
});

test('T10 comp. 3b: sem palavra de 4 letras vale a primeira palavra', () => {
  assert.deepEqual(entradas([{ texto: 'fim da era' }], ditas(['era', 20], ['fim', 50])), [50]);
});

test('T10 comp. 3c: quando_ manda no texto do elemento', () => {
  const palavras = ditas(['muro', 30], ['ponte', 60]);

  assert.deepEqual(entradas([{ texto: 'muro', quando: 'PONTE.' }], palavras), [60]);
});

test('T10 comp. 3c: palavra#2 e a segunda vez em que a palavra e dita', () => {
  const palavras = ditas(['muro', 30], ['muro', 90]);

  assert.deepEqual(entradas([{ texto: 'muro', quando: 'muro#2' }], palavras), [90]);
});

test('T10 comp. 3c: #2 que nao existe nao quebra e respeita os limites', () => {
  const r = entradas([{ texto: 'porta' }, { texto: 'janela', quando: 'muro#2' }], ditas(['porta', 30], ['muro', 40]));

  assert.ok(r[1] >= r[0] && r[1] <= 223, `${r}`);
});

test('T10 comp. 3d: sem fala os elementos entram em intervalos iguais nos primeiros 60 %, carimbo por ultimo', () => {
  const r = entradas([{ texto: 'um' }, { texto: 'dois' }, { texto: 'tres' }, { texto: 'carimbo' }], []);

  const passos = [r[1] - r[0], r[2] - r[1], r[3] - r[2]];
  assert.ok(passos.every((p) => p > 0) && Math.max(...passos) - Math.min(...passos) <= 1, `${r}`);
  assert.ok(r[0] >= 0 && r[3] <= 144, `${r}`);
});

test('T10 comp. 3d: palavra nao achada na fala cai nos intervalos', () => {
  const semFala = entradas([{ texto: 'porta' }, { texto: 'janela' }], []);

  assert.deepEqual(entradas([{ texto: 'porta' }, { texto: 'janela' }], ditas(['outra', 200])), semFala);
});

test('T10 comp. 3e: elemento dito antes nao passa na frente do que vem antes dele', () => {
  const [primeiro, segundo] = entradas([{ texto: 'porta' }, { texto: 'janela' }], ditas(['janela', 20], ['porta', 90]));

  assert.equal(primeiro, 90);
  assert.ok(segundo >= 90, `${segundo}`);
});

test('T10 comp. 3e: quando_ pode por um elemento antes do anterior', () => {
  const palavras = ditas(['janela', 20], ['porta', 90]);

  assert.deepEqual(entradas([{ texto: 'porta' }, { texto: 'x', quando: 'janela' }], palavras), [90, 20]);
});

test('T10 comp. 3e: titulo e imagem principal entram ate 0,3 s, e o que vem antes deles tambem', () => {
  const r = entradas(
    [{ texto: 'chapeu' }, { texto: 'titulo', noComeco: true }], ditas(['chapeu', 50], ['titulo', 120]),
  );

  assert.ok(r.every((q) => q >= 0 && q <= 7) && crescente(r), `${r}`);
});

test('T10 comp. 3e: quando_ manda no titulo', () => {
  const r = entradas([{ texto: 'titulo', noComeco: true, quando: 'ponte' }], ditas(['ponte', 100]));

  assert.deepEqual(r, [100]);
});

test('T10 comp. 3e: todo elemento entra ate 0,7 s antes do fim, tambem com quando_', async (t) => {
  for (const fps of [12, 24, 30]) {
    await t.test(`${fps} fps`, () => {
      const tempo = { duracao: fps * 10, fps };
      const palavras = ditas(['porta', tempo.duracao - 1]);

      const r = entradas([{ texto: 'porta' }, { texto: 'x', quando: 'porta' }], palavras, tempo);

      assert.ok(r.every((q) => q <= tempo.duracao - 0.7 * fps), `${r} em ${tempo.duracao}`);
    });
  }
});

test('T10 comp. 3: em cena muito curta nenhuma entrada fica negativa nem passa do fim', async (t) => {
  for (const duracao of [1, 10, 17]) {
    await t.test(`${duracao} quadros`, () => {
      const tempo = { duracao, fps: 24 };
      const r = [
        ...entradas([{ texto: 'titulo', noComeco: true }, { texto: 'porta' }, { texto: 'fim' }], [], tempo),
        ...inicios('um muro alto', ditas(['muro', 9]), tempo),
      ];
      assert.ok(r.every((q) => Number.isInteger(q) && q >= 0 && q < duracao), `${r}`);
    });
  }
});

test('T10 comp. 3: sem elementos a lista e vazia', () => {
  assert.deepEqual(entradas([], ditas(['um', 10])), []);
});

test('T10 comp. 3c: quando_ com palavra que nao e dita vale a palavra do proprio elemento', async (t) => {
  const palavras = ditas(['porta', 30], ['muro', 40], ['janela', 190]);
  for (const quando of ['ponte', 'muro#2']) {
    await t.test(quando, () => {
      assert.deepEqual(entradas([{ texto: 'janela', quando }], palavras), [190]);
    });
  }
});

test('T10 comp. 3c: titulo com quando_ nao dito continua no comeco', () => {
  const [r] = entradas([{ texto: 'titulo', noComeco: true, quando: 'ponte' }], ditas(['titulo', 100]));

  assert.ok(r >= 0 && r <= 7, `${r}`);
});

test('T10 comp. 3c: com quando_ nao dito o elemento segue a ordem da leitura', () => {
  const [primeiro, segundo] = entradas(
    [{ texto: 'porta' }, { texto: 'janela', quando: 'ponte' }], ditas(['janela', 20], ['porta', 90]),
  );

  assert.equal(primeiro, 90);
  assert.ok(segundo >= 90, `${segundo}`);
});

test('T10 comp. 15: elemento vazio nao atrasa os outros', () => {
  const r = entradas(
    [{ texto: 'porta' }, { texto: '' }, { texto: '' }, { texto: 'janela' }], ditas(['porta', 0], ['janela', 10]),
  );

  assert.deepEqual([r[0], r[3]], [0, 10]);
});

test('T10 comp. 15: elemento vazio nao entra na divisao dos intervalos', () => {
  const [porta, , janela] = entradas([{ texto: 'porta' }, { texto: '' }, { texto: 'janela' }], []);
  const semVazio = entradas([{ texto: 'porta' }, { texto: 'janela' }], []);

  assert.deepEqual([porta, janela], semVazio);
});

test('T10 comp. 15: elemento vazio no comeco nao ocupa lugar na ordem', () => {
  const r = entradas([{ texto: '' }, { texto: 'porta' }, { texto: 'janela' }], []);

  assert.deepEqual(r.slice(1), entradas([{ texto: 'porta' }, { texto: 'janela' }], []));
});
