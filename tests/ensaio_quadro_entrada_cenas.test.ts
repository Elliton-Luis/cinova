// T11 comp. 7: toda cena ensaio_* aceita entrada.
import { assertDiferentes, assertIguais, linhaDoTempo, prepararQuadros, quadro } from './quadro_de_teste.ts';
import { test } from 'node:test';

prepararQuadros();

const CENAS = [
  'ensaio_frase | 4s | texto="Todo muro cai"',
  'ensaio_comparacao | 4s | esq_titulo="Muro" dir_titulo="Ponte"',
  'ensaio_imagem_texto | 4s | imagem="quadrantes.png" titulo="O fim"',
  'ensaio_imagem | 4s | imagem="quadrantes.png"',
];

test('T11 comp. 7: a entrada move cada cena no comeco e nao muda o quadro final', async (t) => {
  for (const cena of CENAS) {
    await t.test(cena.split(' ')[0], async () => {
      const corte = linhaDoTempo(cena);
      const deslizada = linhaDoTempo(`${cena} entrada="direita"`);

      assertDiferentes(await quadro(corte, 4), await quadro(deslizada, 4), 'no começo');
      await assertIguais(await quadro(corte, 80), await quadro(deslizada, 80), 'depois da entrada');
    });
  }
});
