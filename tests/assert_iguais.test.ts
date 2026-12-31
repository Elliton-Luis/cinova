// assertIguais dos quadros com auditor: a diferença só falha quando se repete.
import { assertIguais } from './anuncio_tela_de_teste.ts';
import type { Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const liso = (valor: number): Buffer => Buffer.alloc(3000, valor);

/** Um quadro que sai como `desenhos[0]` e, a cada vez que é refeito, como o seguinte. */
function quadroDeMentira(desenhos: Buffer[], vez = 0, refeitos = { n: 0 }): Tela & { refeitos: { n: number } } {
  const refazer = async () => {
    refeitos.n += 1;
    return quadroDeMentira(desenhos, vez + 1, refeitos);
  };
  const rgb = desenhos[Math.min(vez, desenhos.length - 1)]!;
  return { textos: [], imagens: [], largura: 40, altura: 25, rgb, refazer, refeitos };
}

test('diferença que some na repetição passa', async () => {
  for (const desenhos of [[liso(200), liso(0)], [liso(200), liso(200), liso(0)]]) {
    const a = quadroDeMentira(desenhos);
    await assertIguais(a, quadroDeMentira([liso(0)]), 'some');
    assert.equal(a.refeitos.n, desenhos.length - 1);
  }
});

test('diferença que fica falha depois de 2 repetições', async () => {
  const [a, b] = [quadroDeMentira([liso(200)]), quadroDeMentira([liso(0)])];

  await assert.rejects(assertIguais(a, b, 'fica'), /fica: deviam ser iguais \(1\)/);
  assert.deepEqual([a.refeitos.n, b.refeitos.n], [2, 2]);
});
