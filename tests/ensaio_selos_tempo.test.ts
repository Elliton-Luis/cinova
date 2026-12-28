// T26 comp. 5 e 8: entrada, saída e permanência, em quadros de verdade.
import { fala, logo } from './ensaio_selos_de_teste.ts';
import { FPS, caixaDe, desenhar, gravarPrint, prepararQuadrosComSelos } from './ensaio_selos_quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CenaDeSelo } from './ensaio_selos_de_teste.ts';

const imagem = gravarPrint('tempo', 800, 500);
const FALAS = fala('veja agora e siga ate o fim'); // veja 1 s; fim 4 s
const PEDIDO: CenaDeSelo = { selos: [`imagem="${imagem}" quando="veja"`], falas: FALAS };
const COM_ATE: CenaDeSelo = { selos: [`imagem="${imagem}" quando="veja" ate="fim"`], falas: FALAS };
const CARTA: CenaDeSelo = { selos: [logo('netflix', 'veja')], falas: FALAS };
const AUTOMATICO: CenaDeSelo = { falas: fala('netflix subiu') }; // netflix em 1 s
const CURTA: CenaDeSelo = { segundos: 3, falas: fala('netflix subiu') };
const ENTRA = FPS;
const FIM = 10 * FPS;

prepararQuadrosComSelos([PEDIDO, CARTA]);

const visto = async (cena: CenaDeSelo, frame: number, cor: 'magenta' | 'ciano') =>
  (await desenhar(cena, frame)).pontos(cor).length;
const largura = async (frame: number) => {
  const c = caixaDe((await desenhar(PEDIDO, frame)).pontos('magenta'));
  return c.x1 - c.x0;
};

test('T26 comp. 5: antes da palavra nao ha selo, e a entrada vai de maior para o tamanho certo em 4 a 6 quadros', async () => {
  assert.equal(await visto(PEDIDO, ENTRA - 1, 'magenta'), 0);
  const final = await largura(ENTRA + 40);

  const comecando = await largura(ENTRA + 1);
  const assentado = await largura(ENTRA + 6);

  assert.ok(comecando > final * 1.04, `no comeco ${comecando}, no fim ${final}`);
  assert.ok(Math.abs(assentado - final) <= 1, `6 quadros depois ${assentado}, no fim ${final}`);
});

test('T26 comp. 5: sem ate, o selo fica ate 0,3 s antes do fim da cena', async () => {
  assert.ok((await visto(PEDIDO, FIM - 16, 'magenta')) > 0, 'saiu cedo demais');
  assert.equal(await visto(PEDIDO, FIM - 6, 'magenta'), 0);
});

test('T26 comp. 1 e 5: com ate, o selo sai na palavra em 6 quadros', async () => {
  const ate = 4 * FPS;

  assert.ok((await visto(COM_ATE, ate - 8, 'magenta')) > 0, 'saiu antes da palavra');
  assert.equal(await visto(COM_ATE, ate + 7, 'magenta'), 0);
});

test('T26 comp. 8: o logo automatico fica 4 s', async () => {
  assert.equal(await visto(AUTOMATICO, ENTRA - 1, 'ciano'), 0);
  assert.ok((await visto(AUTOMATICO, ENTRA + 4 * FPS - 8, 'ciano')) > 0, 'saiu antes de 4 s');
  assert.equal(await visto(AUTOMATICO, ENTRA + 4 * FPS + 7, 'ciano'), 0);
});

test('T26 comp. 8: em cena curta o logo automatico sai 0,3 s antes do fim', async () => {
  assert.ok((await visto(CURTA, 3 * FPS - 16, 'ciano')) > 0, 'saiu cedo demais');
  assert.equal(await visto(CURTA, 3 * FPS - 6, 'ciano'), 0);
});

test('T26 comp. 18: sem quando, o selo aparece 0,5 s depois do comeco da cena', async () => {
  const semQuando: CenaDeSelo = { selos: [`imagem="${imagem}"`], falas: FALAS };

  assert.equal(await visto(semQuando, FPS / 2 - 1, 'magenta'), 0, 'entrou cedo demais');
  assert.ok((await visto(semQuando, FPS / 2 + 6, 'magenta')) > 0, 'nao entrou');
});

