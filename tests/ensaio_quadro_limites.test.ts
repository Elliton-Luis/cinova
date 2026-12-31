// T10 comp. 5, 6, 7 e 13: ensaio_imagem_texto com textos no limite, medido no quadro.
import {
  assertDiferentes, assertIguais, falaCom, lerPixels, linhaDoTempo, prepararQuadros, quadro,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const TITULO = 'Opinião é razão '.repeat(10).slice(0, 60);
const TEXTO = 'Não há juízo sem crítica '.repeat(10).slice(0, 140);
const TEXTOS = `chapeu="Ética e razão" titulo="${TITULO}" destaque="razão" texto="${TEXTO}"`;
const CARIMBO = 'carimbo="REFUTADO" quando_carimbo="selo"';
const DIFERENCA_VISIVEL = 40;
// Fração da altura onde a legenda começa (engine/audio/legendas_ass.ts: base em 89 % ou 77 %).
const PROPORCOES: [string, number, number, number][] = [['16:9', 480, 270, 0.83], ['9:16', 270, 480, 0.71]];

const difere = (a: Buffer, b: Buffer, i: number): boolean =>
  Math.max(Math.abs(a[i] - b[i]), Math.abs(a[i + 1] - b[i + 1]), Math.abs(a[i + 2] - b[i + 2])) > DIFERENCA_VISIVEL;
const pontos = (rgb: Buffer): number[] => Array.from({ length: rgb.length / 3 }, (_, p) => p);
const mudados = (a: Buffer, b: Buffer): number[] => pontos(a).filter((p) => difere(a, b, p * 3));

async function desenharPng(params: string, formato: string, legendas: boolean, selo = 5, frame = 150): Promise<Buffer> {
  const tl = linhaDoTempo(`ensaio_imagem_texto | 8s | ${params}`, falaCom(['selo', selo]), 'ensaio_escuro', formato);
  return quadro({ ...tl, legendas }, frame);
}

const desenhar = async (params: string, formato: string, legendas: boolean): Promise<Buffer> =>
  lerPixels(await desenharPng(params, formato, legendas));

function assertNaAreaUtil(conteudo: number[], largura: number, altura: number, limiteDeBaixo: number): void {
  assert.ok(conteudo.length > 0, 'quadro vazio');
  const fora = conteudo.filter((p) => {
    const [x, y] = [(p % largura) / largura, Math.floor(p / largura) / altura];
    return x < 0.05 || x > 0.95 || y < 0.05 || y > limiteDeBaixo;
  });
  const linhas = fora.map((p) => Math.floor(p / largura) / altura);
  assert.equal(fora.length, 0, `fora da área útil: alturas ${Math.min(...linhas)} a ${Math.max(...linhas)}`);
}

test('T10 comp. 5, 6 e 13: textos no limite ficam na area util e o carimbo nao cobre o texto', async (t) => {
  assert.deepEqual([TITULO.length, TEXTO.length], [60, 140]);
  for (const [formato, largura, altura, faixa] of PROPORCOES) {
    for (const legendas of [false, true]) {
      const nome = `${formato} ${legendas ? 'com' : 'sem'} legenda`;
      const limite = legendas ? faixa : 0.95;
      // Referência: a mesma cena sem parâmetro nenhum (só o fundo).
      const fundo = await desenhar('', formato, legendas);
      const comCarimbo = await desenhar(`${TEXTOS} ${CARIMBO}`, formato, legendas);
      // Referência do texto: a mesma cena parada, antes de o carimbo entrar. Tirar o parâmetro
      // `carimbo` mudaria o lugar do texto. A palavra tardia deixa o carimbo para o fim.
      const paradoCedo = await desenharPng(`${TEXTOS} ${CARIMBO}`, formato, legendas, 180, 100);
      const paradoTarde = await desenharPng(`${TEXTOS} ${CARIMBO}`, formato, legendas, 180, 130);
      const antesDoCarimbo = lerPixels(paradoTarde);
      const comImagem = await desenhar(`${TEXTOS} ${CARIMBO} imagem="alta.png"`, formato, legendas);

      await t.test(`${nome}: so texto`, () => {
        assertNaAreaUtil(mudados(comCarimbo, fundo), largura, altura, limite);
      });
      await t.test(`${nome}: com imagem`, () => {
        assertNaAreaUtil(mudados(comImagem, fundo), largura, altura, limite);
      });
      await t.test(`${nome}: o carimbo nao cobre o texto`, async () => {
        await assertIguais(paradoCedo, paradoTarde, 'o texto parado antes do carimbo');
        const carimbo = mudados(comCarimbo, antesDoCarimbo);
        const coberto = carimbo.filter((p) => difere(antesDoCarimbo, fundo, p * 3));
        assert.ok(carimbo.length > 50, `o carimbo não apareceu: ${carimbo.length} pontos`);
        assert.equal(coberto.length, 0, `${coberto.length} pontos de texto cobertos`);
      });
    }
  }
});

test('T10 comp. 7: o credito aparece junto da imagem', async (t) => {
  for (const tipo of ['ensaio_imagem_texto', 'ensaio_imagem']) {
    await t.test(tipo, async () => {
      const cena = `${tipo} | 4s | imagem="alta.png" titulo="O fim" faixa="O fim"`;

      const com = await quadro(linhaDoTempo(`${cena} credito="Acervo do museu, CC0"`));

      assertDiferentes(com, await quadro(linhaDoTempo(cena)), 'com e sem crédito');
    });
  }
});

test('T10 comp. 7: sem imagem o texto ocupa o meio da tela, sem metade vazia', async () => {
  const fundo = await desenhar('', '16:9', false);
  const colunas = mudados(await desenhar(TEXTOS, '16:9', false), fundo).map((p) => (p % 480) / 480);

  const [esquerda, direita] = [Math.min(...colunas), Math.max(...colunas)];
  assert.ok(esquerda < 0.45 && direita > 0.55, `texto de ${esquerda} a ${direita}`);
});
