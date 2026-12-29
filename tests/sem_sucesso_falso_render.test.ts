// T37 comp. 5 e "Nunca": o navegador no render de segmentos, e o `conferir` reprovado.
import { conferirQueNenhumFicouAberto, projetoDeUmaCena, rodarComDuble, so } from './sem_sucesso_falso_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const UM_NAVEGADOR = { HS_NAVEGADORES: '1' };

describe('T37: render de segmentos', { concurrency: true }, () => {
  for (const comando of ['previa', 'produzir']) {
    test(`comp. 5: ${comando} com o navegador caído dá erro claro, sem nova tentativa`, async () => {
      const id = await projetoDeUmaCena(`segmento_caido_${comando}`);

      const r = await rodarComDuble([comando, id], { ...UM_NAVEGADOR, HS_NAVEGADOR_CAI: '1' });

      assert.equal(r.status, 1, r.tudo);
      assert.match(r.stderr, /navegador/i, r.tudo);
      assert.doesNotMatch(r.stderr, /parou antes de terminar/, r.tudo);
      assert.equal(so(r, 'abre').length, 1, r.tudo);
      conferirQueNenhumFicouAberto(r);
    });
  }

  test('Nunca: conferir reprovado continua saindo com 1, com o relatório e sem a mensagem nova', async () => {
    const id = await projetoDeUmaCena('reprovado');

    const r = await rodarComDuble(['conferir', id], { ...UM_NAVEGADOR, HS_CLIPE_CURTO: '1' });

    assert.equal(r.status, 1, r.tudo);
    assert.match(r.stdout, /Aprovável: NÃO/, r.tudo);
    assert.match(r.stdout, /não foram assistidos\/ouvidos por humano/);
    assert.equal(r.stderr, '', r.tudo);
  });
});
