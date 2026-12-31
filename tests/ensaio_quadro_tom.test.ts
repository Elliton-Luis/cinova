// T11 comp. 8 e T12 comp. 13: o tom sépia a pedido nas obras, nunca na marca do canal.
import {
  assertDiferentes, assertIguais, desenharPontos, ehAzul, linhaDoTempo, prepararQuadros, quadro, type Ponto,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const OBRAS = [
  'ensaio_imagem | 4s | imagem="azul.png" modo="cheia"',
  'ensaio_imagem | 4s | imagem="azul.png"',
  'ensaio_imagem_texto | 4s | imagem="azul.png" titulo="O fim"',
  'ensaio_frase | 4s | imagem="azul.png" texto="Fé"',
  'ensaio_dueto | 4s | esq_imagem="vermelho.png" dir_imagem="azul.png"',
];
const desenhar = (cena: string) => quadro(linhaDoTempo(cena), 80);

// T12 comp. 13: o sépia deixou de ser o padrão.
test('T12 comp. 13: as obras usam a cor original, e tom="sepia" liga o tom', async (t) => {
  for (const cena of OBRAS) {
    await t.test(cena, async () => {
      const padrao = await desenhar(cena);
      await assertIguais(padrao, await desenhar(`${cena} tom="original"`), 'padrão e original');
      assertDiferentes(padrao, await desenhar(`${cena} tom="sepia"`), 'com e sem tom');
    });
  }
});

test('T11 comp. 8: o tom e leve e puxa para o sepia', async () => {
  const cena = 'ensaio_imagem | 4s | imagem="azul.png" modo="cheia" movimento="nenhum"';
  const meio = (p: Ponto) => p.x === 240 && p.y === 60;
  const [sepia] = (await desenharPontos(`${cena} tom="sepia"`, 80)).pontos.filter(meio);
  const [original] = (await desenharPontos(cena, 80)).pontos.filter(meio);

  assert.ok(sepia.r > original.r + 5, `vermelho: ${original.r} e ${sepia.r}`);
  assert.ok(ehAzul(sepia), `o tom não é leve: ${sepia.r}, ${sepia.g}, ${sepia.b}`);
});

const ENCERRAMENTO = 'ensaio_encerramento | 4s | titulo="Canal de Teste"';

test('T11 comp. 8: a marca do encerramento nunca recebe o tom', async () => {
  const q = await desenharPontos(`${ENCERRAMENTO} imagem="marca.png" tom="sepia"`, 90);
  const puros = q.pontos.filter((p) => p.b > 240 && p.r < 12 && p.g < 12);

  assert.ok(puros.length > 200, `só ${puros.length} pontos com a cor original da marca`);
});

test('T11: o encerramento mostra o nome, com ou sem marca', async () => {
  const sem = await desenhar(ENCERRAMENTO);

  assertDiferentes(sem, await desenhar('ensaio_encerramento | 4s'), 'com e sem título');
  assertDiferentes(sem, await desenhar(`${ENCERRAMENTO} imagem="marca.png"`), 'com e sem marca');
});
