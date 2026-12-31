// T45 correção 7: o REGRAS.md diz para onde aponta cada rótulo. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './obra_de_teste.ts';
import { lerRegras } from './reproduziveis_regras_de_teste.ts';

test('T45 correcao 7: a secao dos rotulos do REGRAS.md cobre as 4 etapas das 3 obras', () => {
  const secao = lerRegras(MODELO).split(/^(?=## )/m).find((s) => /^## .*r[oó]tulo/i.test(s));
  assert.ok(secao, 'falta uma secao "## ... rotulos"');

  for (const obra of [/casa/i, /pr[eé]dio/i, /rua/i]) assert.match(secao, obra);
  assert.match(secao, /etapa/i);
  for (const numero of ['1', '2', '3', '4']) assert.match(secao, new RegExp(`\\b${numero}\\b`), `etapa ${numero}`);
});
