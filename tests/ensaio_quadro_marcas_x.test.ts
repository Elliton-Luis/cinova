// T11 comp. 6: o X sobre a imagem.
import {
  assertDiferentes, assertIguais, caixa, desenharPontos, ehVermelho, falaCom, linhaDoTempo, prepararQuadros, quadro,
  type Quadro,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const vermelhos = (q: Quadro) => q.pontos.filter(ehVermelho);
const IMAGEM_TEXTO = 'ensaio_imagem_texto | 8s | imagem="claro.png" titulo="Teste" tom="original"';
const MARCA = `${IMAGEM_TEXTO} marca="x" quando_marca="selo"`;
const SOME = `${MARCA} quando_marca_some="limpa"`;
const FALAS: [string, number][] = [['teste', 0], ['selo', 60], ['limpa', 130]];
const desenhar = (cena: string, frame: number) => quadro(linhaDoTempo(cena, falaCom(...FALAS)), frame);

test('T11 comp. 6: o X entra traco por traco, sobre a imagem, e a escurece', async () => {
  const antes = await desenharPontos(MARCA, 55, FALAS);
  const entrando = await desenharPontos(MARCA, 64, FALAS);
  const inteiro = await desenharPontos(MARCA, 110, FALAS);
  const clara = antes.pontos.map((p) => p.r > 180 && p.g > 180 && p.b > 180);
  const imagem = caixa(antes.pontos.filter((_, i) => clara[i]));

  assert.equal(vermelhos(antes).length, 0, 'X antes de quando_marca');
  const [parcial, total] = [vermelhos(entrando).length, vermelhos(inteiro).length];
  assert.ok(total > 100 && parcial > 0 && parcial < 0.8 * total, `${parcial} de ${total} pontos`);
  const x = caixa(vermelhos(inteiro));
  assert.ok(x.esquerda >= imagem.esquerda - 4 && x.direita <= imagem.direita + 4, 'X fora da imagem');
  const media = (q: Quadro) => {
    const g = q.pontos.filter((p, i) => clara[i] && !(p.r > p.g + 40)).map((p) => p.g);
    return g.reduce((a, b) => a + b, 0) / g.length;
  };
  assert.ok(media(inteiro) < media(antes) - 20, `imagem: ${media(antes)} e depois ${media(inteiro)}`);
});

test('T11 comp. 6: sem quando_marca_some o X fica ate o fim', async () => {
  assert.ok(vermelhos(await desenharPontos(MARCA, 191, FALAS)).length > 100);
});

test('T11 comp. 6: quando_marca_some tira o X e a imagem clareia de novo', async () => {
  assertDiferentes(await desenhar(MARCA, 100), await desenhar(IMAGEM_TEXTO, 100), 'com X');
  await assertIguais(await desenhar(SOME, 175), await desenhar(IMAGEM_TEXTO, 175), 'depois de sumir');
});
