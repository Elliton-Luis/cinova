// T12 comp. 9: o nome do canal sobre obra clara, no MP4.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CENA, CLARA, produzir } from './mp4_de_teste.ts';

// O alto à esquerda em 1920×1080, abaixo da linha de progresso.
const [LC, AC] = [960, 190];
const RECORTE = `scale=1920:1080,crop=${LC}:${AC}:0:16`;
const linear = (v: number) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4);
const luminancia = (q: Buffer, i: number) => 0.2126 * linear(q[i]) + 0.7152 * linear(q[i + 1]) + 0.0722 * linear(q[i + 2]);

test('T12 comp. 9: o nome do canal se le sobre obra clara', async () => {
  const quadroDe = async (nome: string, canal: string) => (await produzir(nome, canal, CLARA, RECORTE, LC * AC * 3))[CENA - 3];
  const [nomeado, limpo] = [await quadroDe('claro_com', 'canal: Canal de Teste'), await quadroDe('claro_sem', '')];
  const [xs, ys]: number[][] = [[], []];
  for (let p = 0; p < LC * AC; p++) {
    if ([0, 1, 2].some((k) => Math.abs(nomeado[p * 3 + k] - limpo[p * 3 + k]) > 60)) {
      xs.push(p % LC);
      ys.push(Math.floor(p / LC));
    }
  }
  assert.ok(xs.length > 100, 'o nome do canal não apareceu');
  // Na caixa das letras, o fundo é a maioria: a letra é o extremo claro ou o extremo escuro.
  const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
  const luzes: number[] = [];
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) luzes.push(luminancia(nomeado, (y * LC + x) * 3));
  luzes.sort((a, b) => a - b);
  const em = (f: number) => luzes[Math.floor((luzes.length - 1) * f)] + 0.05;
  const contraste = Math.max(em(0.95) / em(0.5), em(0.5) / em(0.05));

  assert.ok(contraste >= 4.5, `contraste ${contraste.toFixed(2)}`);
});
