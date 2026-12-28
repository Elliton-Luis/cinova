// T24 comp. 5: a faixa mais curta que o vídeo, medida no WAV que o FFmpeg gera.
import { amostras, gravarFaixa, mixar, nivel, tom } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const MUSICA = [600];
const linha = (arquivo: string) => `musica: arquivo="${arquivo}"`;
const janelas = (de: number, ate: number) =>
  Array.from({ length: Math.floor((ate - de) / 0.2) }, (_, i) => Number((de + i * 0.2).toFixed(1)));

test('T24 comp. 5: faixa curta repete com cruzamento de 4 s, sem emenda seca nem buraco', async () => {
  // 16 s: 600 Hz na primeira metade e 900 Hz na segunda. O cruzamento vai de 12 a 16 s e mistura os dois.
  const faixa = gravarFaixa('duas_partes', '0.5*sin(2*PI*if(lt(t,8),600,900)*t)', 16);
  const x = amostras((await mixar({ musica: linha(faixa), segundos: 24 })).wav);
  const cheio = nivel(x, [600], 2, 3);

  for (const t of [13, 14.8]) {
    assert.ok(nivel(x, [600], t, t + 0.2) > cheio - 14, `${t} s sem o começo da faixa`);
    assert.ok(nivel(x, [900], t, t + 0.2) > cheio - 14, `${t} s sem o fim da faixa`);
  }
  assert.deepEqual(janelas(1.2, 21.4).filter((t) => nivel(x, [600, 900], t, t + 0.2) < cheio - 9), []);
});

test('T24 comp. 5: faixa menor que o cruzamento toca do comeco ao fim', async () => {
  const x = amostras((await mixar({ musica: linha(tom('curtinha', 600, 0.5, 3)) })).wav);
  const cheio = nivel(x, MUSICA, 2, 2.2);

  assert.deepEqual(janelas(1.2, 9.6).filter((t) => nivel(x, MUSICA, t, t + 0.2) < cheio - 9), []);
});

test('T24 comp. 5: em faixa menor que 12 s o cruzamento e um terco da faixa', async () => {
  // 9 s: cruzamento de 3 s, de 6 a 9 s. Em 5 s ainda não há o começo da segunda volta.
  const faixa = gravarFaixa('terco', '0.5*sin(2*PI*if(lt(t,4.5),600,900)*t)', 9);
  const x = amostras((await mixar({ musica: linha(faixa) })).wav);
  const cheio = nivel(x, [600], 2, 3);

  assert.ok(nivel(x, [600], 5, 5.2) < cheio - 30, 'o cruzamento começa antes de um terço da faixa');
  assert.ok(nivel(x, [600], 7.4, 7.6) > cheio - 10 && nivel(x, [900], 7.4, 7.6) > cheio - 10, 'sem mistura no cruzamento');
});

test('T24 comp. 5: faixa de 2 s em video de 600 s gera o audio inteiro', async () => {
  const faixa = tom('dois_segundos', 600, 0.5, 2);

  const { wav } = await mixar({ musica: linha(faixa), segundos: 600 });

  const cheio = nivel(amostras(wav, 2, 1), MUSICA, 0, 1);
  for (const inicio of [300, 595]) {
    const x = amostras(wav, inicio, 2);
    const buracos = janelas(0, 1.8).filter((t) => nivel(x, MUSICA, t, t + 0.2) < cheio - 9);
    assert.deepEqual(buracos, [], `buraco depois de ${inicio} s`);
  }
});

