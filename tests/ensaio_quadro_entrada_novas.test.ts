// T11 comp. 7: toda cena ensaio_* aceita entrada.
import { assertDiferentes, assertIguais, linhaDoTempo, prepararQuadros, quadro } from './quadro_de_teste.ts';
import { test } from 'node:test';

prepararQuadros();

const CENAS = [
  'ensaio_mapa | 4s | centro="Poder" ramos="Igreja: dogma; Armas: lança"',
  'ensaio_linha_tempo | 4s | titulo="Disputa" eventos="1277|Censura;1323|Resposta"',
  'ensaio_dueto | 4s | esq_imagem="vermelho.png" dir_imagem="azul.png"',
  'ensaio_encerramento | 4s | titulo="Canal de Teste"',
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
