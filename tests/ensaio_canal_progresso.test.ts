// T12 comp. 1 e 2: nome do canal e linha de progresso no MP4, com o Remotion e o FFmpeg de verdade.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import { A, CENA, L, produzir } from './mp4_de_teste.ts';

let com: Buffer[];
let sem: Buffer[];
before(async () => {
  com = await produzir('com', 'canal: Canal de Teste');
  sem = await produzir('sem', '');
});

/** Pontos diferentes numa região do quadro. */
function diferentes(a: Buffer, b: Buffer, x0: number, x1: number, y0: number, y1: number): number {
  let total = 0;
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const i = (y * L + x) * 3;
      if ([0, 1, 2].some((k) => Math.abs(a[i + k] - b[i + k]) > 40)) total++;
    }
  }
  return total;
}
// Alto à esquerda, abaixo da linha de progresso.
const canto = (a: Buffer, b: Buffer) => diferentes(a, b, 0, L / 2, 6, A / 5);

/** Até onde vai, da esquerda, o dourado nas primeiras linhas do quadro. */
function fimDaLinha(q: Buffer): number {
  let fim = 0;
  for (let y = 0; y < 8; y++) {
    for (let x = 0; x < L; x++) {
      const [r, g, b] = q.subarray((y * L + x) * 3, (y * L + x) * 3 + 3);
      if (r > 110 && g > 80 && r - b > 50 && g - b > 30) fim = Math.max(fim, x + 1);
    }
  }
  return fim;
}

test('T12 comp. 1: o nome do canal aparece no alto a esquerda, menos no encerramento', () => {
  assert.equal(com.length, 3 * CENA);
  for (const [cena, quadro] of [['a', CENA - 3], ['b', 2 * CENA - 3]] as const) {
    assert.ok(canto(com[quadro], sem[quadro]) > 20, `sem o nome do canal na cena ${cena}`);
  }
  assert.ok(canto(com[3 * CENA - 3], sem[3 * CENA - 3]) < 5, 'o nome do canal ficou no encerramento');
});

test('T12 comp. 1: sem o campo canal, o canto fica vazio', () => {
  const q = sem[CENA - 3];
  const claros = Array.from({ length: A / 5 - 6 }, (_, y) => y + 6)
    .flatMap((y) => Array.from({ length: L / 2 }, (_, x) => (y * L + x) * 3))
    .filter((i) => Math.max(q[i], q[i + 1], q[i + 2]) > 90).length;

  assert.ok(claros < 5, `${claros} pontos claros no canto`);
});

test('T12 comp. 2: a linha dourada cresce do comeco ao fim do video', () => {
  const fins = [2, CENA + 2, 2 * CENA - 3, 3 * CENA - 1].map((f) => fimDaLinha(sem[f]));

  assert.ok(fins.every((v, i) => i === 0 || v > fins[i - 1]), `não cresce: ${fins}`);
  assert.ok(fins[0] < L * 0.2 && fins[3] > L * 0.95, `não vai do começo ao fim: ${fins}`);
  assert.ok(Math.abs(fins[1] - L * ((CENA + 2) / (3 * CENA))) < L * 0.12, `fora do tempo do vídeo: ${fins}`);
});
