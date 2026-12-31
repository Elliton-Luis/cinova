// T42: o que o teste de som e o dos vídeos usam: o volume medido pelo FFmpeg.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { REPOSITORIO } from './anuncio_de_teste.ts';

export { ANUNCIOS, FORMATOS, lerAnuncio, linhaDoAnuncio } from './anuncio_de_teste.ts';
export const PASTA = { dados: PASTA_DADOS_TESTE, repositorio: REPOSITORIO };

export function volumeDe(arquivo: string): { lufs: number; pico: number } {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', arquivo, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], {
    encoding: 'utf-8',
  });
  const resumo = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  const ler = (padrao: RegExp) => Number(padrao.exec(resumo)?.[1]);
  const medida = { lufs: ler(/I:\s*(-?[\d.]+)\s*LUFS/), pico: ler(/Peak:\s*(-?[\d.]+)\s*dBFS/) };
  assert.ok(Number.isFinite(medida.lufs) && Number.isFinite(medida.pico), r.stderr);
  return medida;
}
