// T12 comp. 6: o significado entra junto com o termo.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, prepararAuditoria, roteiroEmTela, tela } from './auditoria_de_teste.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

test('T12 comp. 6: o significado entra junto com o termo', async (t) => {
  const falas = falaCom(['agora', 0], ['physis', 60]);
  for (const tipo of ['ensaio_frase', 'ensaio_imagem', 'ensaio_imagem_texto']) {
    await t.test(tipo, async () => {
      const tl = roteiroEmTela(
        `== c1 ${tipo} | 5s | texto="Frase" imagem="claro.png" termo="Physis" significado="natureza viva" quando_termo="physis"`,
        '16:9', falas,
      );
      const [antes, depois] = [junto(await tela(tl, 40)), junto(await tela(tl, 100))];

      assert.ok(!antes.includes('physis') && !antes.includes('natureza'), `antes da palavra: ${antes}`);
      assert.ok(depois.includes('physis') && depois.includes('natureza'), `depois da palavra: ${depois}`);
    });
  }
});
