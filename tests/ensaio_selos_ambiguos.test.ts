// T26 comp. 9 e 10: `latam` e `xp`, com o origens.json do repositório no acervo isolado.
import { PASTA_LOGOS, carimbos, fala, validar } from './ensaio_selos_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const DO_REPOSITORIO = path.join(import.meta.dirname, '..', 'assets', 'logos');
// Antes de qualquer leitura dos logos: troca a lista de mentira pela verdadeira.
for (const arquivo of ['origens.json', 'latam.png', 'xp.png']) {
  copyFileSync(path.join(DO_REPOSITORIO, arquivo), path.join(PASTA_LOGOS, arquivo));
}

test('T26 comp. 9 e 10: latam e xp nao entram sozinhos e o validar avisa', async (t) => {
  for (const nome of ['latam', 'xp']) {
    await t.test(nome, () => {
      const cenas = [{ falas: fala(`a ${nome} subiu`) }];

      assert.deepEqual(carimbos(cenas), []);
      const r = validar(cenas);
      assert.deepEqual(r.erros, []);
      assert.deepEqual(r.avisos.filter((a) => a.includes(`logo=${nome}`)),
        [`A fala diz "${nome}". Se for a empresa, ponha: @ selo logo=${nome} quando="${nome}".`]);
    });
  }
});

test('T26 comp. 9: empresa sem ambiguidade do mesmo origens.json continua a entrar', () => {
  assert.equal(carimbos([{ falas: fala('a netflix subiu') }]).length, 1);
});
