// T46 item 22: o mesmo produto em cenas seguidas muda de tamanho, ângulo e movimento, sempre do mesmo jeito.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './anuncio_modelo_de_teste.ts';
import { assertIguais, mudados } from './anuncio_tela_de_teste.ts';

prepararAuditoria();

const linha = (produto: string) => {
  const extra = produto ? ` produto=${produto}` : '';
  const cenas = ['a', 'b', 'c'].map((id) => `== ${id} venda_gancho | 3s | texto="Bateu a fome?"${extra}`);
  return MODELO.mudo(MODELO.roteiro(cenas.join('\n')));
};

/** O mesmo instante de cada uma das 3 cenas, sem o texto. */
async function quadros(produto: string): Promise<Tela[]> {
  const tl = linha(produto);
  const saida: Tela[] = [];
  for (const cena of tl.cenas) saida.push(await tela(tl, cena.inicio + Math.floor(cena.duracao * 0.7), true));
  return saida;
}

test('T46 item 22: o produto muda de uma cena para a seguinte, e uma das vezes e um detalhe de perto', async () => {
  const [sem, com] = [await quadros(''), await quadros('pizza')];

  for (const [a, b] of [[0, 1], [1, 2]]) {
    const mudou = mudados(com[a], com[b]) - mudados(sem[a], sem[b]);
    assert.ok(mudou > 0.002, `cenas ${a + 1} e ${b + 1}: o produto nao mudou (${mudou})`);
  }
  // De perto, o desenho ocupa bem mais do quadro.
  const areas = com.map((quadro, i) => mudados(quadro, sem[i]));
  assert.ok(Math.max(...areas) > Math.min(...areas) * 1.5, `areas: ${areas.join(', ')}`);
});

test('T46 item 22: a mudanca e deterministica', async () => {
  const [primeira, segunda] = [await quadros('pizza'), await quadros('pizza')];

  for (const [i, quadro] of primeira.entries()) await assertIguais(quadro, segunda[i], `cena ${i + 1}`);
});
