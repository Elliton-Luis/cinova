// O MP4 de um vídeo curto, com o Remotion e o FFmpeg de verdade, devolvido em quadros.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { renderizarProjeto2D } from '../engine/render/renderizador.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export const [L, A] = [480, 270];
export const FPS = 12;
export const CENA = 2 * FPS;

export const CENAS = '== a ensaio_frase | 2s | texto="Um"\n== b ensaio_frase | 2s | texto="Dois"\n'
  + '== fim ensaio_encerramento | 2s | titulo="Fim"\n';
// Obra branca em tela cheia atrás do nome do canal.
export const CLARA = '== a ensaio_imagem | 2s | imagem="originais/claro.png" modo="cheia" movimento="nenhum"\n';

function linhaDoTempo(cabecalho: string, cenas: string): TimelineProjeto {
  const roteiro = interpretarRoteiro(
    `titulo: Canal\nperfil: ensaio_escuro\nformato: 16:9\nfps: ${FPS}\n${cabecalho}\n${cenas}`,
  );
  const tl = montarTimelineProjeto(roteiro, carregarPerfil('ensaio_escuro'), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [] };
}

/** Os quadros do MP4, em 480x270. A prévia passa pela mesma montagem do final, em menos tempo. */
export async function produzir(
  nome: string, cabecalho: string, cenas = CENAS, filtro = `scale=${L}:${A}`, tamanho = L * A * 3,
): Promise<Buffer[]> {
  const pasta = path.join(PASTA_DADOS_TESTE, nome);
  const intermediarios = path.join(pasta, 'intermediarios');
  mkdirSync(intermediarios, { recursive: true });
  mkdirSync(path.join(pasta, 'originais'), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'color=0xF0F0F0:s=1600x900', '-frames:v', '1', path.join(pasta, 'originais', 'claro.png')]);
  const audio = path.join(pasta, 'voz.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '6', audio]);
  const saidaMp4 = path.join(pasta, 'final.mp4');
  await renderizarProjeto2D({
    timeline: linhaDoTempo(cabecalho, cenas), pastaProjeto: pasta, pastaIntermediarios: intermediarios,
    audioFinalWav: audio, saidaMp4, modo: 'previa',
  });
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', saidaMp4, '-vf', filtro,
    '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  return Array.from({ length: r.stdout.length / tamanho }, (_, i) => r.stdout.subarray(i * tamanho, (i + 1) * tamanho));
}
