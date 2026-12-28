// T24, Cuidados (fala por clipes): a mixagem aguenta um vídeo com muitas falas curtas.
import { FPS, amostras, ensaio, gravarVoz, nivel, pastaNova, textoDoRoteiro, tom } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { mixarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

test('T24 comp. 2: 150 clipes curtos geram o audio com a voz ate o fim e a musica', async () => {
  const pasta = pastaNova();
  const perfil = ensaio();
  const faixa = tom('muitas', 600, 0.5, 14);
  const segundos = 76;
  const roteiro = interpretarRoteiro(textoDoRoteiro([{ segundos }], [`musica: arquivo="${faixa}"`]));
  const modelo = path.join(pasta, 'originais', 'clipe.wav');
  gravarVoz(modelo, [[0, 0.4]], 0.4);
  // Nome curto, como o dos clipes do TTS: o comando do Windows tem limite de tamanho.
  const falas = Array.from({ length: 150 }, (_, i) => {
    const arquivo = path.join(pasta, 'originais', `cena_${String(i).padStart(3, '0')}_0.wav`);
    copyFileSync(modelo, arquivo);
    return { id: `f${i}`, arquivo, quem: 'narrador', texto: 'fala', inicio: (i * FPS) / 2, duracao: 10 };
  });
  const timeline: TimelineProjeto = {
    titulo: 'Som', perfil: perfil.id, formato: roteiro.formato, duracao: segundos * FPS, tema: perfil.tema,
    legenda: perfil.legenda, legendas: false, grao_1080p: 0, vinheta: 0, musica: roteiro.musica,
    cenas: [{ id: 'c0', tipo: 'ensaio_frase', transicao: 'corte', params: {}, inicio: 0, duracao: segundos * FPS }],
    falas, sons: [],
  };
  const wav = path.join(pasta, 'audio_final.wav');

  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);

  const fim = amostras(wav, 74, 0.5);
  assert.ok(nivel(fim, [200, 350], 0.1, 0.3) > -40, 'a última fala sumiu');
  assert.ok(nivel(amostras(wav, 30, 1), [600], 0, 1) > -60, 'a música sumiu');
});
