// T26 comp. 10 e 11: o que o `validar` avisa, sem recusar.
import { fala, logo, print, validar, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const dizer = (frase: string): CenaDeSelo => ({ falas: fala(frase) });
const sobre = (avisos: string[], nome: RegExp) => avisos.filter((a) => nome.test(a));
const AVISO_VALE = 'A fala diz "vale". Se for a empresa, ponha: @ selo logo=vale quando="vale".';

test('T26 comp. 10: nome ambiguo na fala avisa com o texto do contrato, sem recusar', () => {
  const r = validar([dizer('nada vale tanto')]);

  assert.deepEqual(r.erros, []);
  assert.deepEqual(sobre(r.avisos, /logo/i), [AVISO_VALE]);
});

test('T26 comp. 10: um aviso por empresa', () => {
  const r = validar([dizer('vale o que vale'), dizer('vale o azul')]);

  assert.equal(sobre(r.avisos, /logo=vale/).length, 1, r.avisos.join('\n'));
  assert.equal(sobre(r.avisos, /logo=azul/).length, 1, r.avisos.join('\n'));
});

test('T26 comp. 10: com o logo ja posto no roteiro, o ambiguo nao avisa', () => {
  const r = validar([{ selos: [logo('vale', 'vale')], falas: fala('nada vale tanto') }]);

  assert.deepEqual(sobre(r.avisos, /vale/i), []);
});

test('T26 comp. 11: a cena da primeira mencao com 2 selos avisa', () => {
  const cheia: CenaDeSelo = { id: 'cena_cheia', selos: [print('veja'), print('tempo')], falas: fala('veja a netflix um tempo') };
  const r = validar([cheia]);

  assert.deepEqual(r.erros, []);
  assert.equal(sobre(r.avisos, /netflix/i).length, 1, r.avisos.join('\n'));
});

test('T26 comp. 11: do sexto logo em diante, so aviso', () => {
  const empresas = ['netflix', 'spotify', 'nubank', 'ifood', 'uber', 'google', 'apple'];
  const r = validar(empresas.map((e) => dizer(`a ${e} subiu`)));

  assert.deepEqual(r.erros, []);
  assert.ok(sobre(r.avisos, /google/i).length === 1 && sobre(r.avisos, /apple/i).length === 1, r.avisos.join('\n'));
  assert.deepEqual(sobre(r.avisos, /netflix|spotify|nubank|ifood|uber/i), []);
});

test('T26 comp. 11: cinco logos nao geram aviso', () => {
  const r = validar(['netflix', 'spotify', 'nubank', 'ifood', 'uber'].map((e) => dizer(`a ${e} subiu`)));

  assert.deepEqual(sobre(r.avisos, /logo|selo|netflix|uber/i), []);
});
