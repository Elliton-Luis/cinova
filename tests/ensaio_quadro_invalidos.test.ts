// T11 comp. 10 e 11: valor inválido usa o padrão ou o limite mais próximo; o padrão escrito não muda nada.
import { linhaDoTempo, prepararQuadros, psnr, PSNR_MINIMO_DB, quadro } from './quadro_de_teste.ts';
import { repetirSeDiferem } from './repetir_quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const CHEIA = 'ensaio_imagem | 4s | imagem="quadrantes.png" modo="cheia"';
const INTEIRA = 'ensaio_imagem | 4s | imagem="quadrantes.png"';
const TEXTO = 'ensaio_imagem_texto | 4s | imagem="claro.png" titulo="O fim"';

// [nome, cena, parâmetro, parâmetros válidos aceitos como resultado, quadro]
const CASOS: [string, string, string, string[], number][] = [
  ['foco sem numero', CHEIA, 'foco="abc" zoom="2"', ['zoom="2"'], 80],
  ['foco fora do intervalo', CHEIA, 'foco="5,-2" zoom="2"', ['foco="1,0" zoom="2"', 'zoom="2"'], 80],
  ['zoom acima de 3', CHEIA, 'foco="0.3,0.3" zoom="9"', ['foco="0.3,0.3" zoom="3"', 'foco="0.3,0.3"'], 80],
  ['zoom abaixo de 1', CHEIA, 'zoom="0.2"', ['zoom="1"'], 80],
  ['entrada desconhecida', INTEIRA, 'entrada="gira"', [''], 4],
  ['entrada corte escrita', INTEIRA, 'entrada="corte"', [''], 4],
  ['modo desconhecido', INTEIRA, 'modo="xyz"', [''], 80],
  ['tom desconhecido', INTEIRA, 'tom="xyz"', [''], 80],
  ['marca desconhecida', TEXTO, 'marca="y"', [''], 80],
];

test('T11 comp. 10 e 11: valor invalido nao quebra o render e usa o padrao ou o limite', async (t) => {
  for (const [nome, cena, extra, aceitos, frame] of CASOS) {
    await t.test(nome, async () => {
      const desenhar = (params: string) => quadro(linhaDoTempo(`${cena} ${params}`), frame);
      const invalido = await desenhar(extra);
      const medidas: number[] = [];
      for (const params of aceitos) {
        const [x, y] = await repetirSeDiferem(invalido, await desenhar(params), (p, q) => psnr(p, q) < PSNR_MINIMO_DB);
        medidas.push(psnr(x, y));
      }

      assert.ok(Math.max(...medidas) >= PSNR_MINIMO_DB, `${medidas} dB`);
    });
  }
});
