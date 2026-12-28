// O auditor mede a mesma tela que o Remotion fotografa, mesmo com a imagem atrasada (PC carregado).
import { defeitos, prepararAuditoria, roteiroEmTela, tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararAuditoria();

test('o auditor espera a imagem que ainda carrega', async () => {
  let atrasados = 0;
  defeitos.atual = (nome) => {
    if (!nome.endsWith('vermelho.png')) return undefined;
    atrasados++;
    return 1500;
  };
  const tl = roteiroEmTela('== c1 ensaio_imagem_texto | 5s | imagem="vermelho.png" movimento=nenhum titulo="Um título"');
  const q = await tela(tl, tl.duracao - 2);
  defeitos.atual = undefined;

  assert.ok(atrasados > 0, 'a imagem não foi pedida');
  assert.ok(q.imagens.length > 0, 'o auditor mediu a tela antes de a imagem chegar');
});
