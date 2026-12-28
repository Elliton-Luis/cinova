// T10 comp. 14: o volume e o pico vêm do resumo final do FFmpeg, nunca das linhas por instante.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { lerResumoEbur128, medirAudioEbur128 } from '../engine/render/medicoes_de_midia.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

// Linhas de um log real do FFmpeg: o primeiro instante fica em -70 LUFS.
const INSTANTES = `
[Parsed_ebur128_0 @ 0001] t: 0.0999792  TARGET:-23 LUFS    M:-120.7 S:-120.7     I: -70.0 LUFS       LRA:   0.0 LU  FTPK: -41.9 -41.6 dBFS  TPK: -41.9 -41.6 dBFS
[Parsed_ebur128_0 @ 0001] t: 0.499979   TARGET:-23 LUFS    M: -14.3 S:-120.7     I: -15.8 LUFS       LRA:   0.0 LU  FTPK:  -5.0  -5.0 dBFS  TPK:  -2.9  -2.9 dBFS
`;
const resumo = (pico: string) => `[Parsed_ebur128_0 @ 0001] Summary:

  Integrated loudness:
    I:         -14.2 LUFS
    Threshold: -24.6 LUFS

  Loudness range:
    LRA:         3.4 LU
    Threshold: -34.5 LUFS
    LRA low:   -16.2 LUFS
    LRA high:  -12.9 LUFS

  True peak:
    Peak:       ${pico} dBFS
`;

test('T10 comp. 14: as linhas por instante em -70 LUFS antes do resumo nao valem', () => {
  assert.deepEqual(lerResumoEbur128(INSTANTES + resumo('-2.7')), { lufs_integrado: -14.2, true_peak_dbtp: -2.7 });
});

test('T10 comp. 14: log sem resumo da valores nulos', async (t) => {
  for (const [nome, log] of [['so linhas por instante', INSTANTES], ['log vazio', '']]) {
    await t.test(nome, () => {
      assert.deepEqual(lerResumoEbur128(log), { lufs_integrado: null, true_peak_dbtp: null });
    });
  }
});

test('T10 comp. 14: pico -inf da pico nulo', () => {
  assert.deepEqual(lerResumoEbur128(INSTANTES + resumo('-inf')), { lufs_integrado: -14.2, true_peak_dbtp: null });
});

test('T10 comp. 14: num audio real a medida e a do resumo, nao -70 LUFS', async () => {
  // Senoide de 1 kHz com pico em -18 dBFS, nos dois canais.
  const audio = path.join(PASTA_DADOS_TESTE, 'senoide.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=1000:sample_rate=48000:duration=3', '-ac', '2', audio]);
  const semFalas = { formato: { fps: 24 }, falas: [] } as unknown as TimelineProjeto;

  const r = await medirAudioEbur128(audio, semFalas);

  const { lufs_integrado: lufs, true_peak_dbtp: pico } = r;
  assert.ok(lufs !== null && lufs > -26 && lufs < -16, `lufs ${lufs}`);
  assert.ok(pico !== null && pico > -23 && pico < -17, `pico ${pico}`);
});
