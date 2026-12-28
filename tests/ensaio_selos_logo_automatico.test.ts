// T26 comp. 8, 9, 11 e 12: quando o logo entra sozinho. Cada entrada se ouve pelo carimbo.
import { carimbos, ensaio, fala, logo, naPalavra, print, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import type { PerfilVideo } from '../engine/contratos.ts';

const dizer = (frase: string): CenaDeSelo => ({ falas: fala(frase) });

test('T26 comp. 8: o logo entra na palavra, so na primeira vez do video', () => {
  const q = carimbos([dizer('a Netflix subiu e netflix caiu'), dizer('outra vez netflix')]);

  assert.ok(naPalavra(q, [1.5]), String(q));
});

test('T26 comp. 8: maiuscula, acento e pontuacao nao importam', async (t) => {
  for (const frase of ['o NETFLIX, caiu', 'o Nétflix caiu', 'o Itaú caiu', 'o ITAU. caiu']) {
    await t.test(frase, () => assert.ok(naPalavra(carimbos([dizer(frase)]), [1.5]), frase));
  }
});

test('T26 comp. 8: nome com mais de uma palavra precisa de todas, em sequencia', async (t) => {
  const casos: [string, number[]][] = [
    ['nas casas bahia hoje', [1.5]],
    ['nas Casas Bahia, hoje', [1.5]],
    ['nas casas hoje', []],
    ['na bahia hoje', []],
    ['na bahia casas hoje', []],
    ['casas da bahia', []],
  ];
  for (const [frase, segundos] of casos) {
    await t.test(frase, () => assert.ok(naPalavra(carimbos([dizer(frase)]), segundos), String(carimbos([dizer(frase)]))));
  }
});

test('T26 comp. 8: pedaco de palavra nao e a empresa', () => {
  assert.deepEqual(carimbos([dizer('vamos netflixar e uberizar tudo')]), []);
});

test('T26 comp. 9: com a lista nomes, vale o que se fala nela e nao a chave', () => {
  assert.ok(naPalavra(carimbos([dizer('o meli subiu')]), [1.5]));
  assert.deepEqual(carimbos([dizer('o mercado livre subiu')]), []);
});

test('T26 comp. 9: item ambiguo nunca entra sozinho', () => {
  assert.deepEqual(carimbos([dizer('nada vale o azul do ceu')]), []);
});

test('T26 comp. 9: o origens.json do repositorio marca como ambiguos os itens do contrato', () => {
  const origens = JSON.parse(readFileSync(path.join(import.meta.dirname, '..', 'assets/logos/origens.json'), 'utf-8'));
  const ambiguos = Object.keys(origens).filter((k) => origens[k].ambiguo === true).sort();

  assert.deepEqual(ambiguos, ['99', 'americanas', 'azul', 'boticario', 'caixa', 'claro', 'claude', 'ea', 'enjoei', 'ford',
    'globo', 'gol', 'inter', 'latam', 'meta', 'natura', 'notion', 'oi', 'puma', 'riachuelo', 'shell', 'slack', 'stone', 'tesla', 'tim',
    'vale', 'visa', 'vivo', 'x', 'xp', 'zoom']);
});

test('T26 comp. 11: o logo que o roteiro ja poe, em qualquer cena, cala o automatico', () => {
  const q = carimbos([dizer('a netflix subiu'), { selos: [logo('netflix', 'fim')], falas: fala('no fim') }]);

  assert.ok(naPalavra(q.map((x) => x - 10 * 24), [1.5]), String(q));
});

test('T26 comp. 11: o logo de outra empresa no roteiro nao cala o automatico', () => {
  const q = carimbos([dizer('a netflix subiu'), { selos: [logo('spotify', 'fim')], falas: fala('no fim') }]);

  assert.equal(q.length, 2, String(q));
});

test('T26 comp. 11: cena com 2 selos nao recebe o automatico, nem na mencao seguinte', () => {
  const cheia: CenaDeSelo = { selos: [print('veja'), print('depois')], falas: fala('veja a netflix e um bom tempo depois') };

  assert.deepEqual(carimbos([cheia, dizer('a netflix outra vez')]), []);
});

test('T26 comp. 11: cena com 1 selo ainda recebe o automatico', () => {
  assert.equal(carimbos([{ selos: [print('veja')], falas: fala('veja so que a netflix subiu') }]).length, 1);
});

test('T26 comp. 11: no maximo 5 logos automaticos por video', async (t) => {
  const cinco = ['netflix', 'spotify', 'nubank', 'ifood', 'uber'].map((e) => dizer(`a ${e} subiu`));
  await t.test('5 empresas', () => assert.equal(carimbos(cinco).length, 5));
  await t.test('6 empresas', () => {
    const q = carimbos([...cinco, dizer('a google subiu')]);

    assert.equal(q.length, 5);
    assert.ok(q.every((x) => x < 50 * 24), 'o sexto entrou no lugar de um dos cinco');
  });
});

test('T26 comp. 11: logo posto pelo roteiro nao gasta o limite dos automaticos', () => {
  const cenas = [{ selos: [logo('apple', 'fim')], falas: fala('no fim') },
    ...['netflix', 'spotify', 'nubank', 'ifood', 'uber'].map((e) => dizer(`a ${e} subiu`))];

  assert.equal(carimbos(cenas).length, 6);
});

test('T26 comp. 12: logos: nenhum desliga o automatico e mantem o selo pedido', () => {
  const cenas = [dizer('a netflix subiu'), { selos: [logo('spotify', 'fim')], falas: fala('no fim') }];

  const q = carimbos(cenas, { cabecalho: ['logos: nenhum'] });

  assert.ok(q.length === 1 && q[0] >= 10 * 24, String(q));
});

test('T26: o ensaio liga o logo automatico e perfil sem o bloco selos nao tem', () => {
  const comBloco = ensaio() as PerfilVideo & { selos?: { logo_automatico?: boolean } };
  const { selos, ...semBloco } = comBloco;

  assert.equal(selos?.logo_automatico, true);
  assert.deepEqual(carimbos([dizer('a netflix subiu')], { perfil: semBloco as PerfilVideo }), []);
});
