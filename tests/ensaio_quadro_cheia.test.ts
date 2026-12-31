// T11 comp. 3: ensaio_imagem com modo="cheia". Imagens de cor pura, sem tom sépia.
import {
  assertDiferentes, assertIguais, borda, desenharPontos, ehVerde, falaCom, linhaDoTempo, prepararQuadros, quadro,
  type Ponto,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const cheia = (imagem: string, extra = '') =>
  `ensaio_imagem | 6s | imagem="${imagem}" modo="cheia" tom="original" ${extra}`;
const desenhar = (cena: string, frame = 100, falas: [string, number][] = []) =>
  quadro(linhaDoTempo(cena, falas.length ? falaCom(...falas) : []), frame);

// A imagem tem a proporção contrária à da tela: sem cobrir, sobra borda.
test('T11 comp. 3: a imagem cobre a tela sem borda vazia, com o foco em cada canto', async (t) => {
  for (const [formato, imagem] of [['16:9', 'verde_alto.png'], ['9:16', 'verde_largo.png']]) {
    for (const foco of ['0,0', '1,0', '0,1', '1,1']) {
      await t.test(`${formato} foco ${foco}`, async () => {
        const q = await desenharPontos(cheia(imagem, `foco="${foco}"`), 100, [], formato);
        const vazios = borda(q).filter((p) => !ehVerde(p));
        assert.equal(vazios.length, 0, `${vazios.length} pontos da borda sem a imagem`);
      });
    }
  }
});

test('T11 comp. 3: com zoom, o foco escolhe o ponto da imagem que aparece', async (t) => {
  // Os quadrantes da imagem: vermelho, verde, azul e amarelo.
  const casos: [string, (p: Ponto) => boolean][] = [
    ['0,0', (p) => p.r > p.g + 5 && p.r > p.b + 5], ['1,0', ehVerde],
    ['0,1', (p) => p.b > p.r + 5 && p.b > p.g + 5],
    ['1,1', (p) => p.r > p.b + 5 && p.g > p.b + 5],
  ];
  for (const [foco, ehDaCor] of casos) {
    await t.test(`foco ${foco}`, async () => {
      const q = await desenharPontos(cheia('quadrantes.png', `foco="${foco}" zoom="3"`), 100);
      const outros = q.pontos.filter((p) => !ehDaCor(p));
      assert.equal(outros.length, 0, `${outros.length} pontos de outro quadrante`);
    });
  }
});

test('T11 comp. 3: o zoom amplia a imagem', async () => {
  const um = await desenhar(cheia('quadrantes.png', 'foco="0.3,0.3" zoom="1"'));

  assertDiferentes(um, await desenhar(cheia('quadrantes.png', 'foco="0.3,0.3" zoom="2"')), 'zoom 1 e 2');
});

test('T11 comp. 3 e 11: sem modo a imagem fica inteira, e a cheia para com movimento=nenhum', async () => {
  const semModo = 'ensaio_imagem | 6s | imagem="quadrantes.png" tom="original"';

  await assertIguais(await desenhar(semModo), await desenhar(`${semModo} modo="inteira"`), 'sem modo e inteira');
  const parada = cheia('quadrantes.png', 'foco="0.3,0.3" zoom="2" movimento="nenhum"');
  await assertIguais(await desenhar(parada, 30), await desenhar(parada, 130), 'quadros 30 e 130');
});
