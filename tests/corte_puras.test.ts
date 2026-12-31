// T59: as funções puras de engine/corte/, com listas escritas à mão.
import {
  achar, assertPerto, branco, colorido, novaPasta, palavra, quadroDaLegenda, REPOSITORIO,
  type Palavra, type Quadro, type Regiao,
} from './corte_de_teste.ts';
import assert from 'node:assert/strict';
import { cpSync } from 'node:fs';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import * as moduloDoEstilo from '../cabine/ferramentas/estilo_do_corte.ts';
import { cortarSom } from '../engine/corte/cortar_som.ts';
import { agruparPalavras } from '../engine/corte/grupos_de_palavras.ts';
import { escreverLegenda } from '../engine/corte/legenda_do_corte.ts';
import { listarTrechosQueFicam } from '../engine/corte/trechos_que_ficam.ts';

type Trecho = { de: number; ate: number };
type Intervalo = { de: number; ate: number };

const trechos = (palavras: Palavra[], extras: { risos?: Intervalo[]; picos?: Intervalo[]; de_s?: number; ate_s?: number } = {}): Trecho[] =>
  listarTrechosQueFicam({ palavras, risos: [], picos: [], de_s: undefined, ate_s: undefined, ...extras });

const total = (lista: Trecho[]) => lista.reduce((soma, t) => soma + t.ate - t.de, 0);
const cobre = (lista: Trecho[], de_s: number, ate_s: number) =>
  lista.some((t) => t.de <= de_s * 30 + 1 && t.ate >= ate_s * 30 - 1);
const juntar = (lista: Trecho[]) => lista.reduce<Trecho[]>((juntos, t) => {
  const ultimo = juntos.at(-1);
  if (ultimo && ultimo.ate === t.de) ultimo.ate = t.ate;
  else juntos.push({ ...t });
  return juntos;
}, []);

describe('T59 trechos que ficam', () => {
  test('comp. 1 e 4: sem de_s e ate_s, vai da primeira a ultima palavra com 0,2 s de margem, em quadros', () => {
    const lista = juntar(trechos([palavra('um', 1, 1.5), palavra('dois', 1.6, 2)]));

    assert.equal(lista.length, 1);
    assertPerto(lista[0]!.de, 24, 1, 'de');
    assertPerto(lista[0]!.ate, 66, 1, 'ate');
    assert.ok(Number.isInteger(lista[0]!.de) && Number.isInteger(lista[0]!.ate));
  });

  test('comp. 1: um riso no comeco ou no fim estende o trecho', () => {
    const lista = juntar(trechos([palavra('um', 2, 2.5)], { risos: [{ de: 1.8, ate: 1.9 }, { de: 2.6, ate: 3 }] }));

    assertPerto(lista[0]!.de, 48, 1, 'de');
    assertPerto(lista.at(-1)!.ate, 96, 1, 'ate');
  });

  test('comp. 1: de_s e ate_s limitam o trecho', () => {
    const lista = juntar(trechos([palavra('um', 1, 1.5), palavra('dois', 1.8, 2.4)], { de_s: 0.8, ate_s: 2.6 }));

    assertPerto(lista[0]!.de, 24, 1, 'de');
    assertPerto(lista.at(-1)!.ate, 78, 1, 'ate');
  });

  test('comp. 1: a palavra entra se o meio dela esta no trecho', () => {
    const palavras = [palavra('fora', 1, 1.4), palavra('dentro', 3, 3.4), palavra('saiu', 5, 5.4)];

    // meios em 1,2 (fora), 3,2 (dentro) e 5,2 (fora)
    const lista = trechos(palavras, { de_s: 1.3, ate_s: 5.1 });

    assert.ok(lista[0]!.de >= 38, JSON.stringify(lista));
    assert.ok(lista.at(-1)!.ate <= 154, JSON.stringify(lista));
    assert.ok(cobre(lista, 3, 3.4));
    // "fora" não segura silêncio: 1,3 até 3,0 encolhe para 0,2 s
    assert.ok(total(lista) <= 30, JSON.stringify(lista));
  });

  test('comp. 2: silencio de mais de 0,5 s vira 0,2 s', () => {
    const lista = trechos([palavra('um', 1, 2), palavra('dois', 5, 6)]);

    assertPerto(total(lista), 36 + 6 + 36, 2, 'quadros');
    assert.ok(cobre(lista, 1, 2) && cobre(lista, 5, 6), JSON.stringify(lista));
  });

  test('comp. 2: silencio de 0,5 s fica inteiro e o de 0,6 s encolhe', () => {
    const igual = juntar(trechos([palavra('um', 1, 2), palavra('dois', 2.5, 3)]));
    const maior = trechos([palavra('um', 1, 2), palavra('dois', 2.6, 3)]);

    assert.equal(igual.length, 1);
    assertPerto(total(igual), 72, 2, '0,5 s');
    assertPerto(total(maior), 36 + 6 + 18, 2, '0,6 s');
  });

  test('comp. 2: antes de um riso ficam ate 0,8 s', () => {
    const lista = trechos([palavra('um', 1, 2)], { risos: [{ de: 5, ate: 6 }] });

    assertPerto(total(lista), 36 + 24 + 30 + 6, 2, 'quadros');
    assert.ok(cobre(lista, 4.3, 6), JSON.stringify(lista));
  });

  test('comp. 2: antes de um pico ficam ate 0,8 s', () => {
    const lista = trechos([palavra('um', 1, 2), palavra('dois', 6, 7)], { picos: [{ de: 4, ate: 5 }] });

    assert.ok(cobre(lista, 3.3, 5), JSON.stringify(lista));
    assertPerto(total(lista), 36 + 24 + 30 + 6 + 36, 3, 'quadros');
  });

  test('comp. 2: silencio de 0,7 s antes de um riso fica inteiro', () => {
    const lista = juntar(trechos([palavra('um', 1, 2)], { risos: [{ de: 2.7, ate: 3 }] }));

    assert.equal(lista.length, 1);
    assertPerto(total(lista), 72, 2, 'quadros');
  });

  test('comp. 3: riso e pico sem palavra nunca saem', () => {
    const lista = trechos([palavra('um', 1, 2), palavra('dois', 20, 21)], {
      risos: [{ de: 7, ate: 9 }], picos: [{ de: 13, ate: 14 }],
    });

    assert.ok(cobre(lista, 7, 9), 'o riso saiu');
    assert.ok(cobre(lista, 13, 14), 'o pico saiu');
  });

  test('comp. 4 e prova: 150 trechos saem em ordem, sem sobreposicao e com todas as palavras', () => {
    const palavras = Array.from({ length: 150 }, (_, i) => palavra('oi', i + 1, i + 1.2));

    const lista = trechos(palavras);

    assert.ok(lista.length >= 150, `${lista.length} trechos`);
    assert.ok(lista.every((t, i) => t.ate > t.de && (i === 0 || t.de >= lista[i - 1]!.ate)));
    assert.deepEqual(palavras.filter((p) => !cobre(lista, p.de, p.ate)), []);
    assertPerto(total(lista), 1806, 10, 'quadros');
  });
});

describe('T59 grupos de palavras', () => {
  const textos = (palavras: Palavra[]) => agruparPalavras(palavras).map((g) => g.map((p) => p.texto));
  const seguidas = (nomes: string[], pessoa = 1) => nomes.map((nome, i) => palavra(nome, i * 0.3, i * 0.3 + 0.3, pessoa));

  test('comp. 10: um grupo tem no maximo 4 palavras, na ordem', () => {
    const grupos = textos(seguidas(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']));

    assert.ok(grupos.every((g) => g.length >= 1 && g.length <= 4), JSON.stringify(grupos));
    assert.deepEqual(grupos.flat(), ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h', 'i']);
    assert.equal(grupos[0]!.length, 4);
  });

  test('comp. 10: 16 letras ficam juntas e 17 se separam', () => {
    assert.deepEqual(textos(seguidas(['abcdefgh', 'ijklmnop'])), [['abcdefgh', 'ijklmnop']]);
    assert.deepEqual(textos(seguidas(['abcdefgh', 'ijklmnopq'])), [['abcdefgh'], ['ijklmnopq']]);
  });

  test('comp. 10: palavra com mais de 16 letras fica sozinha no grupo', () => {
    assert.deepEqual(textos(seguidas(['inconstitucionalissimo'])), [['inconstitucionalissimo']]);
  });

  test('comp. 10: pontuacao final quebra o grupo e a virgula nao', () => {
    assert.deepEqual(textos(seguidas(['oi.', 'ah!', 'eu?', 'sim,', 'foi'])), [['oi.'], ['ah!'], ['eu?'], ['sim,', 'foi']]);
  });

  test('comp. 10: troca de pessoa quebra o grupo', () => {
    const grupos = textos([palavra('a', 0, 0.3, 1), palavra('b', 0.3, 0.6, 2), palavra('c', 0.6, 0.9, null)]);

    assert.deepEqual(grupos, [['a'], ['b'], ['c']]);
  });

  test('comp. 10: intervalo maior que 0,5 s quebra o grupo e o de 0,5 s nao', () => {
    assert.deepEqual(textos([palavra('a', 1, 2), palavra('b', 2.5, 3)]), [['a', 'b']]);
    assert.deepEqual(textos([palavra('a', 1, 2), palavra('b', 2.6, 3)]), [['a'], ['b']]);
  });

  test('comp. 10: sem palavras nao ha grupos', () => {
    assert.deepEqual(agruparPalavras([]), []);
  });
});

describe('T59 corte do som', () => {
  const POR_QUADRO = 1600;
  const LISTA = [{ de: 12, ate: 16 }, { de: 24, ate: 27 }];
  // Dois canais: cada quadro do original tem o próprio número, em centésimos; o direito é o negativo.
  const origem = Float32Array.from({ length: 30 * POR_QUADRO * 2 }, (_, i) =>
    ((10 + Math.floor(i / 2 / POR_QUADRO)) / 100) * (i % 2 ? -1 : 1));
  const saida = () => cortarSom(origem, 2, LISTA, 10);
  const em = (s: Float32Array, amostra: number, canal = 0) => s[amostra * 2 + canal]!;

  test('comp. 6: sao 1600 amostras por quadro e por canal', () => {
    assert.equal(saida().length, 7 * POR_QUADRO * 2);
  });

  test('comp. 6: cada quadro da saida vem do quadro certo do original', () => {
    const s = saida();

    [12, 13, 14, 15, 24, 25, 26].forEach((quadro, i) => {
      assertPerto(em(s, i * POR_QUADRO + 800), quadro / 100, 0.001, `quadro ${i}`);
      assertPerto(em(s, i * POR_QUADRO + 800, 1), -quadro / 100, 0.001, `quadro ${i}, direito`);
    });
  });

  test('comp. 6: a emenda tem 10 ms de saida e 10 ms de entrada', () => {
    const s = saida();
    const emenda = 4 * POR_QUADRO;

    assertPerto(em(s, emenda - 1), 0, 0.005, 'fim do primeiro');
    assertPerto(em(s, emenda), 0, 0.005, 'começo do segundo');
    assert.ok(em(s, emenda - 240) > 0.15 * 0.2 && em(s, emenda - 240) < 0.15 * 0.85, `meio da saída ${em(s, emenda - 240)}`);
    assert.ok(em(s, emenda + 240) > 0.24 * 0.2 && em(s, emenda + 240) < 0.24 * 0.85, `meio da entrada ${em(s, emenda + 240)}`);
    assertPerto(em(s, emenda - 500), 0.15, 0.001, 'antes da saída');
    assertPerto(em(s, emenda + 500), 0.24, 0.001, 'depois da entrada');
  });
});

describe('T59 legenda do corte', () => {
  const estilo = Object.values(moduloDoEstilo).find((v) => typeof v === 'object') as never;
  const pasta = novaPasta('legenda_');
  before(() => cpSync(path.join(REPOSITORIO, 'assets', 'fontes'), path.join(pasta, 'fontes'), { recursive: true }));

  const ass = (grupos: Palavra[][], titulo = 'OI', duracao_s = 4) =>
    String(escreverLegenda({ grupos, titulo, duracao_s, estilo }));
  const quadro = (texto: string, instante: number) => quadroDaLegenda(pasta, texto, instante);
  const TITULO: Regiao = [0, 150, 1080, 700];
  const LEGENDA: Regiao = [0, 1200, 1080, 1650];
  const visivel = (c: [number, number, number]) => Math.max(...c) > 90;

  function caixa(q: Quadro, regiao: Regiao, criterio = visivel) {
    const achados = achar(q, regiao, criterio);
    assert.ok(achados.length > 0, 'nada desenhado na região');
    const xs = achados.map((a) => a[0]);
    const ys = achados.map((a) => a[1]);
    const [x0, x1] = [xs.reduce((a, b) => Math.min(a, b)), xs.reduce((a, b) => Math.max(a, b))];
    const [y0, y1] = [ys.reduce((a, b) => Math.min(a, b)), ys.reduce((a, b) => Math.max(a, b))];
    return { x0, x1, y0, y1, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, altura: y1 - y0 };
  }

  const linhas = (q: Quadro, regiao: Regiao) => {
    const ys = [...new Set(achar(q, regiao, visivel).map((a) => a[1]))].sort((a, b) => a - b);
    return ys.filter((y, i) => i === 0 || y - ys[i - 1]! > 6).length;
  };

  const corDoDestaque = (grupos: Palavra[][], instante: number) => {
    const achados = achar(quadro(ass(grupos), instante), LEGENDA, colorido);
    assert.ok(achados.length > 100, 'sem palavra em destaque');
    return [0, 1, 2].map((i) => achados.reduce((s, a) => s + a[2][i]!, 0) / achados.length) as [number, number, number];
  };
  const distancia = (a: number[], b: number[]) => Math.hypot(...a.map((v, i) => v - b[i]!));
  const fala = (pessoa: number | null, de: number) => [palavra('PALAVRA', de, de + 0.8, pessoa)];

  test('comp. 9: o titulo fica centrado em y=400 do primeiro ao ultimo quadro', () => {
    const texto = ass([[palavra('OI', 1, 1.5)]], 'TITULO', 4);

    for (const instante of [0, 2, 3.96]) {
      const c = caixa(quadro(texto, instante), TITULO);
      assertPerto(c.cy, 400, 40, `y em ${instante}`);
      assertPerto(c.cx, 540, 30, `x em ${instante}`);
    }
  });

  test('comp. 10: a legenda fica centrada em y=1410, em uma linha', () => {
    const q = quadro(ass([[palavra('UMA', 1, 1.4), palavra('LINHA', 1.4, 1.8), palavra('SO', 1.8, 2.2)]]), 1.2);

    const c = caixa(q, LEGENDA);
    assertPerto(c.cy, 1410, 45, 'y');
    assertPerto(c.cx, 540, 35, 'x');
    assert.equal(linhas(q, LEGENDA), 1);
  });

  test('comp. 10: a palavra falada ganha a cor e cresce ate 116%, e as outras ficam brancas', () => {
    const texto = ass([[palavra('HHH', 1, 2), palavra('HHH', 2, 3)]]);
    const primeira = quadro(texto, 1.5);
    const segunda = quadro(texto, 2.5);

    const destaque = caixa(primeira, LEGENDA, colorido);
    const outra = caixa(primeira, LEGENDA, branco);
    assert.ok(destaque.x1 < outra.x0, 'a primeira palavra não é a colorida');
    assert.ok(caixa(segunda, LEGENDA, colorido).x0 > caixa(segunda, LEGENDA, branco).x1, 'o destaque não andou');
    const razao = destaque.altura / outra.altura;
    assert.ok(razao > 1.08 && razao < 1.24, `razão ${razao}`);
  });

  test('comp. 10: um grupo acaba quando o seguinte comeca', () => {
    const texto = ass([[palavra('ANTES', 1, 2.5)], [palavra('DEPOIS', 1.8, 2.8, 2)]]);

    assert.equal(linhas(quadro(texto, 2), LEGENDA), 1);
    assert.equal(achar(quadro(texto, 2), LEGENDA, branco).length, 0, 'sobrou o grupo anterior');
  });

  test('comp. 10: o grupo sai da tela 0,4 s depois da ultima palavra', () => {
    const texto = ass([[palavra('ANTES', 1, 2)], [palavra('DEPOIS', 4.5, 5)]], 'OI', 8);
    const desenhados = (instante: number) => achar(quadro(texto, instante), LEGENDA, visivel).length;

    assert.ok(desenhados(2.33) > 100, 'saiu antes de 0,4 s');
    assert.equal(desenhados(2.47), 0, 'o primeiro grupo ficou na tela');
    assert.ok(desenhados(5.33) > 100, 'o último grupo saiu antes de 0,4 s');
    assert.equal(desenhados(5.47), 0, 'o último grupo ficou na tela');
  });

  test('comp. 10: palavras sem duracao e com o mesmo comeco acendem uma de cada vez, por 2 quadros ou mais', () => {
    const grupo = [palavra('HHH', 10.68, 10.68), palavra('MMM', 10.68, 10.68), palavra('NNN', 10.86, 11.2)];
    const texto = ass([grupo], 'OI', 12);
    const tempo = (t: string) => t.split(':').reduce((soma, parte) => soma * 60 + Number(parte), 0);
    const eventos = texto.split('\n').filter((l) => l.startsWith('Dialogue:') && /HHH|MMM|NNN/.test(l))
      .map((l) => l.split(',')).map((campos) => ({ de: tempo(campos[1]!), ate: tempo(campos[2]!) }))
      .sort((a, b) => a.de - b.de);

    // quadros 318 a 338, de 10,6 s a 11,27 s: onde está a cor em cada um
    const acesas = Array.from({ length: 21 }, (_, i) => {
      const q = quadro(texto, (318 + i) / 30);
      if (achar(q, LEGENDA, visivel).length === 0) return '';
      assert.equal(linhas(q, LEGENDA), 1, `duas linhas no quadro ${318 + i}`);
      const cor = caixa(q, LEGENDA, colorido);
      assert.ok(cor.x1 - cor.x0 < 250, `duas palavras acesas no quadro ${318 + i}`);
      return cor.cx < 470 ? 'H' : cor.cx > 610 ? 'N' : 'M';
    }).join('');

    assert.match(acesas, /^H{2,}M{2,}N{2,}$/);
    assert.ok(eventos.length >= 3, `${eventos.length} eventos`);
    assert.deepEqual(eventos.filter((e, i) => e.ate <= e.de || (i > 0 && e.de < eventos[i - 1]!.ate)), [], 'eventos ao mesmo tempo');
  });

  test('comp. 12: pessoas 1 a 4 ganham a cor pela ordem em que falam no corte', () => {
    const grupos = [fala(3, 0), fala(1, 1), fala(2, 2), fala(4, 3)];
    const naOrdem = [fala(1, 0), fala(2, 1), fala(3, 2), fala(4, 3)];

    const cores = [0.4, 1.4, 2.4, 3.4].map((t) => corDoDestaque(grupos, t));

    cores.forEach((a, i) => cores.slice(i + 1).forEach((b) => assert.ok(distancia(a, b) > 50, `cores iguais: ${a} e ${b}`)));
    cores.forEach((cor, i) => assert.ok(distancia(cor, corDoDestaque(naOrdem, i + 0.4)) < 25, `a cor ${i + 1} mudou com o número`));
  });

  test('comp. 12: a quinta pessoa e null tem destaque amarelo', () => {
    const grupos = [fala(1, 0), fala(2, 1), fala(3, 2), fala(4, 3), fala(5, 4), fala(null, 5)];
    const texto = ass(grupos, 'OI', 7);

    for (const instante of [4.4, 5.4]) {
      const achados = achar(quadro(texto, instante), LEGENDA, colorido);
      assert.ok(achados.length > 100, 'sem destaque');
      const amarelos = achados.filter(([, , [r, g, b]]) => r > 180 && g > 150 && b < 120);
      assert.ok(amarelos.length > achados.length * 0.8, `destaque não é amarelo em ${instante}`);
    }
  });

  test('comp. 9: sem | o titulo de ate 20 letras fica numa linha e o maior quebra em duas', () => {
    const vinte = ass([], 'ABCDEFGHI ABCDEFGHIJ');
    const maior = ass([], 'ABCDEFGHIJ ABCDEFGHIJ');

    assert.equal(linhas(quadro(vinte, 1), TITULO), 1);
    assert.equal(linhas(quadro(maior, 1), TITULO), 2);
  });

  test('comp. 9: o | marca a quebra e nao aparece', () => {
    const comBarra = quadro(ass([], 'HH|HH'), 1);

    assert.equal(linhas(comBarra, TITULO), 2);
    assertPerto(caixa(comBarra, TITULO).cy, 400, 40, 'y');
    const c = caixa(comBarra, TITULO);
    const umaLinha = caixa(quadro(ass([], 'HH'), 1), TITULO);
    assertPerto(c.x1 - c.x0, umaLinha.x1 - umaLinha.x0, 4, 'largura com a barra');
  });

  test('comp. 11: titulo de 40 letras cabe na margem de 60 px', () => {
    for (const titulo of ['ESTE TITULO TEM QUARENTA LETRAS CERTINHO', 'PARALELEPIPEDO MAIS|INCONSTITUCIONAL DE TODOS']) {
      const c = caixa(quadro(ass([], titulo), 1), TITULO);

      assert.ok(c.x0 >= 60 && c.x1 <= 1020, `${titulo}: ${c.x0} a ${c.x1}`);
    }
  });

  test('comp. 11: palavra enorme cabe na margem de 60 px, ja com os 116%', () => {
    const c = caixa(quadro(ass([[palavra('PNEUMOULTRAMICROSCOPICOSSILICOVULCANOCONIOTICO', 1, 2)]]), 1.5), LEGENDA);

    assert.ok(c.x0 >= 60 && c.x1 <= 1020, `${c.x0} a ${c.x1}`);
  });

  test('comp. 13: chaves, barra invertida e quebra de linha nao viram comando', () => {
    const texto = ass([[palavra('{\\an7}{\\pos(0,0)}OI\\N\nAI', 1, 2)]], '{\\pos(0,0)}TITULO\\N');
    const q = quadro(texto, 1.5);

    assertPerto(caixa(q, LEGENDA).cy, 1410, 45, 'legenda');
    assertPerto(caixa(q, TITULO).cy, 400, 40, 'título');
    assert.equal(linhas(q, LEGENDA), 1);
    assert.equal(achar(q, [0, 0, 1080, 140], visivel).length, 0, 'texto saiu do lugar');
    assert.ok(!texto.includes('{\\an7}') && !texto.includes('\\pos(0,0)}'), 'o comando passou para o .ass');
  });

  test('comp. 13: emoji sai do titulo e da legenda', () => {
    const texto = ass([[palavra('OI😀', 1, 1.4), palavra('🔥', 1.4, 1.8)]], 'FOGO 🔥❤️ 👨‍👩‍👧');

    assert.doesNotMatch(texto, /\p{Extended_Pictographic}|‍|️/u);
    assert.match(texto, /OI/i);
    assert.match(texto, /FOGO/i);
  });
});
