// Cores de cliente na obra: a marca se destaca do fundo e a letra sobre ela se lê.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { contraste } from '../perfis/_base/cor.ts';
import { coresDaObra } from '../perfis/obra_em_etapas/cenas/comum/cores.ts';

const tema = carregarPerfil('obra_em_etapas').tema;
const comDestaque = (destaque: string) => coresDaObra({ ...tema, destaque });

// Escuras e médias.
const CLIENTES = ['#0B1F4D', '#111111', '#000000', '#3A0A0A', '#FF0000', '#E53935', '#1F6FD0', '#808080', '#1F7A4D', '#7B2CBF', '#F2C200'];

// Matiz em graus; `null` quando a cor não tem matiz.
function matiz(cor: string): number | null {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  if (maior - menor < 8) return null;
  const h = maior === r ? (g - b) / (maior - menor) : maior === g ? (b - r) / (maior - menor) + 2 : (r - g) / (maior - menor) + 4;
  return (h * 60 + 360) % 360;
}

for (const destaque of CLIENTES) {
  test(`${destaque}: forma da marca com 3:1 e texto com 4,5:1`, () => {
    const c = comDestaque(destaque);
    for (const fundo of [c.ceu, c.nuvem]) assert.ok(contraste(c.cor1, fundo) >= 3, `forma ${c.cor1} sobre ${fundo}`);
    for (const fundo of [c.ceu, c.nuvem]) assert.ok(contraste(c.marca, fundo) >= 4.5, `texto ${c.marca} sobre ${fundo}`);
  });

  test(`${destaque}: o tom mantém o matiz do cliente`, () => {
    const [de, para] = [matiz(destaque), matiz(comDestaque(destaque).cor1)];
    if (de === null) return assert.equal(para, null);
    assert.ok(para !== null && Math.abs(para - de) <= 4, `matiz ${de} virou ${para}`);
  });

  test(`${destaque}: a letra sobre a faixa tem 4,5:1`, () => {
    const c = comDestaque(destaque);
    assert.ok(contraste(c.sobreMarca, c.cor1) >= 4.5, `${c.sobreMarca} sobre ${c.cor1}: ${contraste(c.sobreMarca, c.cor1)}`);
  });
}

test('cor que já se destaca não muda, e a de fábrica fica como está', () => {
  for (const destaque of ['#FF0000', '#F2C200', tema.destaque]) assert.equal(comDestaque(destaque).cor1, destaque);
  assert.equal(coresDaObra(tema).ceu, tema.fundo);
});

test('a luz de janela e luminária é quente com qualquer marca', () => {
  for (const destaque of CLIENTES) assert.equal(comDestaque(destaque).luz, tema.destaque);
});

test('marca amarela ou laranja usa o fundo de fábrica', () => {
  for (const destaque of ['#F2C200', '#FFE08A', '#FF8000', '#E65100']) assert.equal(comDestaque(destaque).ceu, tema.fundo, destaque);
});

test('marca azul-marinho tem um fundo que se reconhece como azul', () => {
  for (const destaque of ['#0B1F4D', '#142D5C', '#000080']) {
    const [r, g, b] = [1, 3, 5].map((i) => parseInt(comDestaque(destaque).ceu.slice(i, i + 2), 16));
    assert.ok(b >= 90 && b - Math.max(r, g) >= 40, `${destaque}: ${comDestaque(destaque).ceu}`);
  }
});
