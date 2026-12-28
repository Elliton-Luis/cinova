// T28 comp. 11: `referencia thumbs` mostra os estilos, os textos e um exemplo que funciona quando copiado.
import { corLisa, gerarOk, rodarCli } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { before, test } from 'node:test';

const obra = corLisa('escura', '0x181818');
let saida = '';
before(async () => {
  const r = await rodarCli(['referencia', 'thumbs']);
  assert.equal(r.status, 0, r.saida);
  saida = r.saida;
});

test('T28 comp. 11: mostra os seis estilos e os textos de cada um', () => {
  for (const nome of ['risco', 'carimbo', 'desmorona', 'cruza', 'papel', 'objeto', 'texto', 'resposta', 'chapeu', 'frase']) {
    assert.match(saida, new RegExp(`\\b${nome}\\b`), `falta "${nome}"`);
  }
});

test('T28 comp. 11: o exemplo copiado (com uma imagem de verdade) gera as thumbs', async () => {
  const exemplo = saida.split('\n').map((l) => l.trim()).filter((l) => /^== \d+ \w+ \|/.test(l)).slice(0, 3);
  assert.ok(exemplo.length > 0, `sem exemplo "== n estilo | ..." na saída:\n${saida}`);

  await gerarOk(exemplo.map((l, i) => l.replace(/^== \d+/, `== ${i + 1}`).replace(/imagem="[^"]*"/, `imagem="${obra}"`)),
    { perfil: 'colagem_editorial' }); // o único caso em que o exemplo pode trazer `papel`
});
