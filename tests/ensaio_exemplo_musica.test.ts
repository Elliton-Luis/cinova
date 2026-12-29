// T12, item 21: o gerar-exemplo leva a faixa do exemplo.txt. Numa cópia do repositório, com o Remotion dublê.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiar, copiarRepositorio } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const copia = copiarRepositorio({ comDependencias: true });
copiar(path.join(REPOSITORIO, 'assets', 'fontes'), path.join(copia.raiz, 'assets', 'fontes'));
const temporaria = mkdtempSync(path.join(tmpdir(), 'cinova_tmp_'));
after(() => { copia.apagar(); rmSync(temporaria, { recursive: true, force: true }); });

// Sons falsos, mudos: o único som do exemplo sem voz que sobra é a música.
const DIR_SONS = path.join(copia.raiz, 'assets', 'sons');
mkdirSync(DIR_SONS, { recursive: true });
const geradoras = readFileSync(path.join(REPOSITORIO, 'engine', 'audio', 'sfx.py'), 'utf-8');
// As gravações que a cópia traz também ficam mudas.
const gravacoes = Object.keys(JSON.parse(readFileSync(path.join(DIR_SONS, 'origens.json'), 'utf-8')));
const criados = [...geradoras.matchAll(/^def (\w+)\(\) -> np\.ndarray:/gm)].map((m) => m[1]);
for (const nome of new Set([...criados, ...gravacoes])) {
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=stereo', '-t', '0.3', path.join(DIR_SONS, `${nome}.wav`)]);
}

/** O maior volume, em dB, na faixa do tom que só a música tem. */
function volumeDoTom(video: string): number {
  const filtro = 'bandpass=f=3000:width_type=h:w=200,volumedetect';
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', video, '-vn', '-af', filtro, '-f', 'null', '-'], { encoding: 'utf-8' });
  const medida = /max_volume: (-?[\d.]+) dB/.exec(r.stderr)?.[1];
  assert.ok(medida, r.stderr);
  return Number(medida);
}

test('T12 item 21: o exemplo do ensaio sai com a faixa que o exemplo.txt declara', () => {
  const roteiro = readFileSync(path.join(REPOSITORIO, 'perfis', 'ensaio_escuro', 'exemplo.txt'), 'utf-8');
  const faixa = /^musica: arquivo="([^"]+)"/m.exec(roteiro)?.[1];
  assert.ok(faixa, 'o exemplo.txt do ensaio não declara música');
  // A faixa de verdade não vai para o Git: um tom no mesmo caminho faz o papel dela.
  mkdirSync(path.dirname(path.join(copia.raiz, faixa)), { recursive: true });
  const formato = faixa.endsWith('.mp3') ? ['-c:a', 'libmp3lame'] : [];
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=3000:sample_rate=48000', '-t', '30', '-ac', '2', ...formato,
    path.join(copia.raiz, faixa)]);

  const env = ambienteDoFilho({ TEMP: temporaria, TMP: temporaria, TMPDIR: temporaria, HS_CODIFICADOR: 'cpu' });
  delete env.HS_RAIZ_DADOS;
  delete env.PEXELS_API_KEY;
  env.NODE_OPTIONS = ['remotion_duble_de_opcoes.ts', 'sons_falsos_no_exemplo.ts']
    .map((nome) => `--import=${pathToFileURL(path.join(import.meta.dirname, nome)).href}`).join(' ');
  env.CINOVA_SONS_FALSOS = DIR_SONS;
  const r = spawnSync(process.execPath, ['cabine/cli.ts', 'gerar-exemplo', '--perfil=ensaio_escuro'], {
    cwd: copia.raiz, env, encoding: 'utf-8', timeout: 110_000,
  });

  assert.equal(r.status, 0, r.stdout + r.stderr);
  const volume = volumeDoTom(path.join(copia.raiz, 'perfis', 'ensaio_escuro', 'exemplo.mp4'));
  assert.ok(volume > -45, `a música não está no exemplo: ${volume} dB`);
});
