// T32 comp. 1, 4, 5 e 8: avisos, o que fica em silêncio e o idioma sem lista.
import { conferirSemApontamento, conferirSoAviso, validar } from './roteiro_fala_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const INTEIRA = 'A fila cresce muito rápido no mercado central.';
const MENOS_DUAS = 'A fila cresce no mercado central.';
const MENOS_TRES = 'A fila cresce mercado central.';

describe('T32 comp. 4: trechos', { concurrency: 4 }, () => {
  test('T32 comp. 4: duas palavras que faltam nao avisam', async () => {
    await conferirSemApontamento(INTEIRA, MENOS_DUAS);
  });

  test('T32 comp. 4: tres palavras que faltam avisam, sem erro', async () => {
    await conferirSoAviso(INTEIRA, MENOS_TRES);
  });

  test('T32 comp. 4: duas palavras que sobram nao avisam', async () => {
    await conferirSemApontamento(MENOS_DUAS, INTEIRA);
  });

  test('T32 comp. 4: tres palavras que sobram avisam, sem erro', async () => {
    await conferirSoAviso(MENOS_TRES, INTEIRA);
  });

  test('T32 comp. 1 e 4: trechos fora de ordem avisam', async () => {
    await conferirSoAviso(
      'Primeiro sobe o aluguel depois encolhe a feira da semana.',
      'Depois encolhe a feira da semana primeiro sobe o aluguel.',
    );
  });
});

test('T32 comp. 1: maiusculas, pontuacao e acentos nao contam', async () => {
  await conferirSemApontamento('NINGUÉM, viu: a saída... NÃO!', 'ninguem viu a saida nao.');
});

const SILENCIOSOS: [string, string, string][] = [
  ['"um, um"', 'Foi um, um caso raro.', 'Foi um caso raro.'],
  ['palavra repetida quatro vezes', 'Acho que que que que vale a pena.', 'Acho que vale a pena.'],
  ['negacao repetida', 'Eu não, não quero sair.', 'Eu não quero sair.'],
  ['"e vi--" somem juntos', 'Eles saíram e vi-- queriam voltar.', 'Eles saíram queriam voltar.'],
  ['corte com hifen e "né"', 'Eles saíram e vi-- né queriam voltar.', 'Eles saíram queriam voltar.'],
  ['"cê", "tá" e "pra"', 'Cê tá pra sair cedo.', 'Você está para sair cedo.'],
  ['"você", "está" e "para"', 'Você está para sair cedo.', 'Cê tá pra sair cedo.'],
  ['"né" junto de cortes', 'A conta chega, né, vi--, né, ao fim.', 'A conta chega ao fim.'],
];

describe('T32 comp. 5: gagueira e forma falada', { concurrency: 4 }, () => {
  for (const [caso, falado, escrito] of SILENCIOSOS) {
    test(`T32 comp. 5: ${caso} nao gera erro nem aviso`, async () => {
      await conferirSemApontamento(falado, escrito);
    });
  }
});

const INGLES = ['idioma: en-us'];

describe('T32 comp. 8: idioma sem lista', { concurrency: 4 }, () => {
  for (const [caso, falado, escrito] of [
    ['negacao', 'The shop did not open today.', 'The shop did open today.'],
    ['numero', 'They sold 45 units today.', 'They sold 46 units today.'],
  ]) {
    test(`T32 comp. 8: ${caso} diferente nao e erro`, async () => {
      const r = await validar(falado, escrito, INGLES);

      assert.equal(r.status, 0, r.texto);
    });
  }

  test('T32 comp. 8: tres palavras que faltam ainda avisam', async () => {
    await conferirSoAviso('The line grows very fast at the central market.', 'The line grows the central market.', INGLES);
  });
});
