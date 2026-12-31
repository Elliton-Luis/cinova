// T43 a T45: o vídeo de demonstração do site. Só lê os arquivos do repositório.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { volumeDe } from './anuncio_som_de_teste.ts';

export function testarVideoDoSite(
  tarefa: string, nome: string, [largura, altura]: [number, number], megas: number, [minimo, maximo]: [number, number],
): void {
  const base = path.join(REPOSITORIO, 'site', 'videos', nome);

  test(`${tarefa}: ${nome} tem ${largura}x${altura}, ${minimo} a ${maximo} s, ate ${megas} MB, faststart, capa e volume`, () => {
    assert.ok(existsSync(`${base}.mp4`) && existsSync(`${base}.jpg`), `faltam ${base}.mp4 e .jpg`);
    assert.ok(statSync(`${base}.mp4`).size <= megas * 1024 * 1024, `${statSync(`${base}.mp4`).size} bytes`);

    const r = spawnSync('ffprobe', ['-v', 'error', '-of', 'json', '-show_format', '-show_streams', `${base}.mp4`], { encoding: 'utf-8' });
    assert.equal(r.status, 0, r.stderr);
    const { streams, format } = JSON.parse(r.stdout);
    const imagem = streams.find((s: any) => s.codec_type === 'video');
    assert.deepEqual([imagem.width, imagem.height], [largura, altura]);
    assert.ok(Number(format.duration) >= minimo && Number(format.duration) <= maximo + 0.1, `${format.duration} s`);

    const bytes = readFileSync(`${base}.mp4`);
    assert.ok(bytes.indexOf('moov') < bytes.indexOf('mdat'), 'moov depois de mdat: falta +faststart');

    const { lufs, pico } = volumeDe(`${base}.mp4`);
    assert.ok(lufs >= -20 && lufs <= -14, `${lufs} LUFS`);
    assert.ok(pico <= -1, `${pico} dBTP`);
  });
}
