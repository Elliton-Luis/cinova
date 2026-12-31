// T42: o vídeo final do site (um modelo, um vídeo). Só lê os arquivos do repositório.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { volumeDe } from './anuncio_som_de_teste.ts';

const LIMITE_BYTES = 4 * 1024 * 1024;
const base = path.join(REPOSITORIO, 'site', 'videos', 'academia-em-pe');

test(`T42: academia-em-pe tem 720x1280, 15 a 22 s, ate 4 MB, faststart, capa e volume`, () => {
  assert.ok(existsSync(`${base}.mp4`) && existsSync(`${base}.jpg`), `faltam ${base}.mp4 e .jpg`);
  assert.ok(statSync(`${base}.mp4`).size <= LIMITE_BYTES, `${statSync(`${base}.mp4`).size} bytes`);

  const r = spawnSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_format', '-show_streams', `${base}.mp4`], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  const { streams, format } = JSON.parse(r.stdout);
  const imagem = streams.find((s: any) => s.codec_type === 'video');
  assert.deepEqual([imagem.width, imagem.height], [720, 1280]);
  assert.ok(Number(format.duration) >= 15 && Number(format.duration) <= 22.1, `${format.duration} s`);

  const bytes = readFileSync(`${base}.mp4`);
  assert.ok(bytes.indexOf('moov') < bytes.indexOf('mdat'), 'moov depois de mdat: falta +faststart');

  const { lufs, pico } = volumeDe(`${base}.mp4`);
  assert.ok(lufs >= -20 && lufs <= -14, `${lufs} LUFS`);
  assert.ok(pico <= -1, `${pico} dBTP`);
});
