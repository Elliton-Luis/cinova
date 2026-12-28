// T15 comp. 8: imagem que não carrega, com o Remotion de verdade.
import { cli, criarProjeto, gravarRoteiro, rodarCli } from './plano_de_teste.ts';
import { FOLHA } from './folha_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const CENA_BOA = '== boa ensaio_frase | 3s | texto="Ideia"';

// Os dois renders correm juntos para o arquivo caber em um minuto.
test('T15 comp. 8: imagem que nao carrega para a folha com o erro da T12; a boa gera a folha', async () => {
  const boa = await criarProjeto(gravarRoteiro('boa', [CENA_BOA]));
  const ruim = await criarProjeto(gravarRoteiro('quebrada', [
    CENA_BOA, '== ruim ensaio_imagem | 3s | imagem="originais/quebrada.png" modo=cheia movimento=nenhum',
  ]));
  mkdirSync(path.join(ruim.pasta, 'originais'), { recursive: true });
  writeFileSync(path.join(ruim.pasta, 'originais', 'quebrada.png'), 'isto não é uma imagem');
  const antes = readFileSync(path.join(ruim.pasta, 'manifesto.json'), 'utf-8');

  const [, r] = await Promise.all([cli(['conferir', boa.id, '--folha']), rodarCli(['conferir', ruim.id, '--folha'])]);

  assert.ok(existsSync(path.join(boa.pasta, FOLHA)), 'a folha do render de verdade não saiu');
  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /quebrada/);
  assert.match(r.stderr, /cena\W{0,4}ruim\b/i);
  assert.match(r.stderr, /não |falt|falh/i);
  assert.equal(existsSync(path.join(ruim.pasta, FOLHA)), false);
  assert.equal(readFileSync(path.join(ruim.pasta, 'manifesto.json'), 'utf-8'), antes);
});
