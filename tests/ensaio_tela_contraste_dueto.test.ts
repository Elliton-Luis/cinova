// T12 comp. 9: contraste no dueto e no encerramento.
import './ambiente_isolado.ts';
import { test } from 'node:test';
import { prepararAuditoria, PROPORCOES } from './auditoria_de_teste.ts';
import { CENAS, linhaDaCena } from './cenas_de_teste_t12.ts';
import { conferirContraste } from './contraste_de_teste.ts';

prepararAuditoria();

test('T12 comp. 9: contraste no dueto, antes e depois de crescer, e no encerramento', async (t) => {
  for (const [formato] of PROPORCOES) {
    await t.test(`${formato} dueto lado a lado`, () => conferirContraste(
      linhaDaCena('ensaio_dueto', { ...CENAS.ensaio_dueto, final_titulo: '', final_texto: '' }), formato,
    ));
    await t.test(`${formato} dueto crescido`, () => conferirContraste(
      linhaDaCena('ensaio_dueto', { ...CENAS.ensaio_dueto, esq_texto: '', dir_texto: '' }), formato,
    ));
    await t.test(`${formato} encerramento`, () => conferirContraste(
      linhaDaCena('ensaio_encerramento', { ...CENAS.ensaio_encerramento, imagem: 'claro.png' }), formato,
    ));
  }
});
