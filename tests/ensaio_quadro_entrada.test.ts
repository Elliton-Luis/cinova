// T11 comp. 7: a entrada cobre a tela toda ao terminar, nas duas proporções. Imagem verde, tela cheia.
import {
  assertIguais, borda, desenharPontos, ehVerde, falaCom, linhaDoTempo, prepararQuadros, quadro,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const cena = (imagem: string, entrada: string) =>
  `ensaio_imagem | 6s | imagem="${imagem}" modo="cheia" tom="original" entrada="${entrada}"`;
// 0,7 s são 16,8 quadros; o círculo tem 1,1 s, 26,4 quadros.
const ENTRADAS: [string, number][] = [['direita', 17], ['sobe', 17], ['circulo', 27]];

test('T11 comp. 7: a entrada comeca sem cobrir a tela e termina com os quatro cantos cobertos', async (t) => {
  for (const [formato, imagem] of [['16:9', 'verde_largo.png'], ['9:16', 'verde_alto.png']]) {
    for (const [entrada, fim] of ENTRADAS) {
      await t.test(`${formato} ${entrada}`, async () => {
        const comeco = await desenharPontos(cena(imagem, entrada), 2, [], formato);
        const terminada = await desenharPontos(cena(imagem, entrada), fim, [], formato);

        assert.ok(borda(comeco).some((p) => !ehVerde(p)), 'a cena já cobre a tela no começo');
        assert.equal(borda(terminada).filter((p) => !ehVerde(p)).length, 0, 'borda descoberta no fim');
      });
    }
  }
});

test('T11 comp. 7: os elementos do comeco aparecem junto com a cena', async (t) => {
  for (const [entrada, fim] of ENTRADAS) {
    await t.test(entrada, async () => {
      const tl = linhaDoTempo(`${cena('verde_largo.png', entrada)} titulo="Pensar"`, falaCom(['pensar', 120]));

      await assertIguais(await quadro(tl, fim), await quadro(tl, 100), 'fim da entrada e cena parada');
    });
  }
});
