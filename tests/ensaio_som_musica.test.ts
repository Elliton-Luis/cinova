// T24 comp. 2, 3, 4 e 6: a música do ensaio, medida no WAV que o FFmpeg gera.
import { amostras, ensaio, lufsIntegrado, mixar, nivel, tom, type Mixagem } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const VOZ = [200, 350];
const MUSICA = [600];
const FALAS: [number, number][] = [[1, 5], [8, 11]]; // pausa de 5 a 8 s
const alta = tom('alta', 600, 0.8);
const baixa = tom('baixa', 600, 0.03);
const linha = (arquivo: string, volume?: number) =>
  `musica: arquivo="${arquivo}"${volume === undefined ? '' : ` volume=${volume}`}`;

async function medir(m: Mixagem) {
  const x = amostras((await mixar(m)).wav);
  const naFala = nivel(x, MUSICA, 2.5, 4.8);
  const janelasDaPausa = [5.6, 6.0, 6.4, 6.8, 7.2, 7.6].map((t) => nivel(x, MUSICA, t, t + 0.3));
  return { abaixo: nivel(x, VOZ, 2.5, 4.8) - naFala, subida: Math.max(...janelasDaPausa) - naFala };
}

const perto = (valor: number, alvo: number, folga: number, oQue: string) =>
  assert.ok(Math.abs(valor - alvo) <= folga, `${oQue}: ${valor.toFixed(1)}, esperado ${alvo} ± ${folga}`);

test('T24 comp. 1 e 2: o perfil do ensaio traz o bloco mixagem com 18 dB abaixo da voz', () => {
  const bloco = (ensaio() as unknown as { mixagem?: Record<string, number> }).mixagem;

  assert.equal(bloco?.musica_abaixo_da_voz_db, 18);
  assert.equal(bloco?.efeito_pico_max_dbfs, -9);
  assert.equal(typeof bloco?.musica_reducao_razao, 'number');
  assert.equal(typeof bloco?.musica_reducao_limite, 'number');
});

test('T24 comp. 2 e 4: faixa alta ou baixa fica 18 dB abaixo da voz e sobe no maximo 6 dB na pausa', async (t) => {
  for (const faixa of [alta, baixa]) {
    await t.test(faixa, async () => {
      const r = await medir({ musica: linha(faixa), voz: FALAS });

      perto(r.abaixo, 18, 2, 'dB abaixo da voz');
      assert.ok(r.subida <= 6.3, `a música sobe ${r.subida.toFixed(1)} dB na pausa`);
      assert.ok(r.subida >= -1, `a música cai ${r.subida.toFixed(1)} dB na pausa`);
    });
  }
});

test('T24 comp. 2 e 4, Cuidados: com fala por clipes valem as mesmas medidas', async () => {
  const r = await medir({ musica: linha(alta), clipes: FALAS });

  perto(r.abaixo, 18, 2, 'dB abaixo da voz');
  assert.ok(r.subida <= 6.3, `a música sobe ${r.subida.toFixed(1)} dB na pausa`);
});

test('T24 comp. 2: a distancia para a voz vem do bloco mixagem do perfil', async () => {
  const perfil = structuredClone(ensaio()) as ReturnType<typeof ensaio> & { mixagem?: Record<string, number> };
  perfil.id = 'outro_nome';
  perfil.mixagem = { ...perfil.mixagem!, musica_abaixo_da_voz_db: 25 };

  perto((await medir({ musica: linha(alta), voz: FALAS, perfil })).abaixo, 25, 2, 'dB abaixo da voz');
});

test('T24 comp. 3: com volume no roteiro vale o volume do roteiro', async () => {
  const naPausa = async (volume: number) =>
    nivel(amostras((await mixar({ musica: linha(alta, volume), voz: FALAS })).wav), MUSICA, 6, 7.8);
  const semVoz = async (volume: number) =>
    nivel(amostras((await mixar({ musica: linha(alta, volume) })).wav), MUSICA, 3, 8);

  perto((await semVoz(0.3)) - (await semVoz(0.03)), 20, 1, 'sem voz, volume 10 vezes maior');
  perto(await semVoz(0.1), 20 * Math.log10((0.8 * 0.1) / Math.SQRT2), 2.5, 'nível da faixa vezes o volume');
  assert.ok((await naPausa(0.4)) - (await naPausa(0.04)) > 10, 'o volume do roteiro não muda o som com voz');
});

test('T24 comp. 6: video sem voz e sem volume tem a musica a -20 LUFS', async (t) => {
  for (const faixa of [alta, baixa]) {
    await t.test(faixa, async () => {
      perto(lufsIntegrado((await mixar({ musica: linha(faixa) })).wav), -20, 1.5, 'LUFS');
    });
  }
});

test('T24 comp. 4: volume=0 no roteiro deixa a musica muda', async () => {
  const x = amostras((await mixar({ musica: linha(alta, 0) })).wav);

  assert.ok(nivel(x, MUSICA, 3, 8) < -100);
});
