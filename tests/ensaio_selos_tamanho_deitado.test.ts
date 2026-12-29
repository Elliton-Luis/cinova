// T26 comp. 16: texto legível em 16:9.
import { testarTamanhoDoTexto, tinta } from './ensaio_selos_tamanho_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

type Retangulo = [x: number, y: number, largura: number, altura: number];

function pintar(retangulos: Retangulo[]) {
  const [largura, altura] = [400, 300];
  const rgb = Buffer.alloc(largura * altura * 3);
  for (const [x, y, l, a] of retangulos) {
    for (let linha = y; linha < y + a; linha++) rgb.fill(200, (linha * largura + x) * 3, (linha * largura + x + l) * 3);
  }
  return { rgb, largura, altura, pontos: () => [] };
}

test('T36 comp. 4: a moldura nao esconde um texto encolhido dentro dela', () => {
  const moldura: Retangulo[] = [[10, 10, 380, 2], [10, 288, 380, 2], [10, 10, 2, 280], [388, 10, 2, 280]];

  const inteiro = tinta(pintar([...moldura, [50, 50, 100, 100]]), []);
  const encolhido = tinta(pintar([...moldura, [50, 50, 60, 60]]), []);

  assert.equal(Math.sqrt(encolhido / inteiro), 0.6);
});

testarTamanhoDoTexto('16:9');
