// T12, rodada 2, item 7: o .srt que já existe e os blocos dos perfis sem legenda em frases.
// No projeto o Remotion é um dublê. A tira de papel está em ensaio_revisao_srt_tira_*.
import { PASTA_DADOS_TESTE } from './projeto_de_teste.ts';
import { conferirSrt } from './srt_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

test('T12 r2 item 7: um projeto sem falas nao apaga o .srt que ja existe', async () => {
  const { renderizarProjeto2D } = await import('../engine/render/renderizador.ts');
  const roteiro = interpretarRoteiro('titulo: S\nperfil: ensaio_escuro\nfps: 12\n== a ensaio_frase | 2s | texto="Um"\n');
  const timeline = montarTimelineProjeto(roteiro, carregarPerfil('ensaio_escuro'), { modo: 'sem_voz' }, (s) => s);
  const pasta = path.join(PASTA_DADOS_TESTE, 'sem_falas');
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  const audio = path.join(pasta, 'voz.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '2', audio]);
  const srt = path.join(pasta, 'final.srt');
  writeFileSync(srt, 'legenda do usuário\n');

  await renderizarProjeto2D({
    timeline: { ...timeline, sons: [] }, pastaProjeto: pasta, pastaIntermediarios: path.join(pasta, 'intermediarios'),
    audioFinalWav: audio, saidaMp4: path.join(pasta, 'final.mp4'), modo: 'final',
  });

  assert.ok(existsSync(srt), 'o .srt foi apagado');
  assert.equal(readFileSync(srt, 'utf-8'), 'legenda do usuário\n');
});

// Os perfis sem legenda em frases com legenda queimada pelo FFmpeg.
test('T12 r2 item 7: sem legenda em frases, o .srt tem os blocos, tempos e pontuacao da tela', async (t) => {
  for (const perfil of ['arquivo_historico', 'documentario_escuro', 'minimalista_dados']) {
    for (const formato of ['16:9', '9:16']) {
      await t.test(`${perfil} ${formato}`, () => conferirSrt(perfil, formato, 'doc_citacao', 'texto="Ideia"'));
    }
  }
});
