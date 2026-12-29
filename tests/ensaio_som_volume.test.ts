// T24 comp. 13 e "Nunca um efeito mais alto que a voz": os níveis medidos no WAV.
import {
  FPS, amostras, ffmpeg, gravarVoz, momentoMaisAlto, mixarSemVoz, nivel, nomes, ordenar, pastaNova, ensaio, textoDoRoteiro, SEM_SOM_DO_FILME, type Cena,
} from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { mixarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

const IMAGEM = 'imagem="originais/a.jpg"';
const AUTOMATICOS: [string, Cena][] = [
  ['caneta_papel', { params: 'texto="verdade nova" risco="nova"' }],
  ['carimbo_borracha', { tipo: 'ensaio_comparacao', params: 'esq_titulo="A" dir_titulo="B" carimbo="PROVA"' }],
  ['impacto', { params: 'texto="Sim" resposta="Não."' }],
  ['whoosh_grave', { params: 'texto="Ideia" entrada=circulo' }],
  ['papel_deslizando', { params: 'texto="Ideia" entrada=direita' }],
  ['papel_pousando', { tipo: 'ensaio_imagem_texto', params: `${IMAGEM} titulo="Ler"` }],
  ['whoosh', { tipo: 'ensaio_dueto', params: 'dir_imagem="originais/b.jpg" dir_texto="Repete"' }],
  ['sino', { tipo: 'ensaio_encerramento', params: 'titulo="Canal"' }],
];

test('T24 comp. 13: cada som automatico fica de -27 a -20 LUFS no momento mais alto, com pico ate -9 dBFS', async (t) => {
  for (const [som, cena] of AUTOMATICOS) {
    await t.test(som, async () => {
      const { wav, timeline } = await mixarSemVoz([cena]);

      assert.deepEqual(nomes(ordenar(timeline)).map((a) => path.basename(a, '.wav')), [som]);
      const { lufs, pico } = momentoMaisAlto(wav);
      assert.ok(lufs >= -27.5 && lufs <= -19.5, `${som}: ${lufs} LUFS`);
      assert.ok(pico <= -8.8, `${som}: pico ${pico} dBFS`);
    });
  }
});

function pastaComApito(): string {
  const pasta = pastaNova();
  ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*2000*t)':s=48000:d=2", '-ac', '2',
    path.join(pasta, 'originais', 'apito.wav')]);
  return pasta;
}
const medirApito = async (som: string) =>
  momentoMaisAlto((await mixarSemVoz([{ segundos: 4, sons: [som] }], pastaComApito(), SEM_SOM_DO_FILME)).wav);

// O teto é -20 LUFS momentâneo e -9 dBFS de pico, o que vier primeiro.
test('T24 comp. 13: som continuo acima do teto e abaixado ate -20 LUFS', async () => {
  const { lufs, pico } = await medirApito('apito 1 v2');

  assert.ok(Math.abs(lufs + 20) <= 0.5, `${lufs} LUFS`);
  assert.ok(pico <= -8.8, `pico ${pico} dBFS`);
});

test('T24 comp. 13: som curto acima do teto e abaixado ate o pico de -9 dBFS', async () => {
  const pasta = pastaNova();
  ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*2000*t)*lt(t,0.02)':s=48000:d=1", '-ac', '2',
    path.join(pasta, 'originais', 'estalo.wav')]);

  const { wav } = await mixarSemVoz([{ segundos: 4, sons: ['estalo 1 v2'] }], pasta, SEM_SOM_DO_FILME);
  const { lufs, pico } = momentoMaisAlto(wav);

  assert.ok(Math.abs(pico + 9) <= 0.5, `pico ${pico} dBFS`);
  assert.ok(lufs <= -19.5, `${lufs} LUFS`);
});

test('T24 comp. 13: som do roteiro abaixo do teto nao e aumentado', async () => {
  const { pico } = await medirApito('apito 1 v0.02');

  assert.ok(pico < -30, `pico ${pico} dBFS`);
});

test('T24 Nunca: nem o som do roteiro no volume maximo fica mais alto que a voz', async () => {
  const pasta = pastaComApito();
  const { timeline } = await mixarSemVoz([{ segundos: 6, sons: ['apito 2 v2'] }], pasta);
  const voz = path.join(pasta, 'originais', 'voz.wav');
  gravarVoz(voz, [[0.5, 5.5]], 6);
  timeline.audio_unico = voz;
  timeline.falas = [{ id: 'f', arquivo: voz, quem: 'narrador', texto: 'fala', inicio: FPS / 2, duracao: 5 * FPS }];
  const wav = path.join(pasta, 'com_voz.wav');

  await mixarTimelineDoProjeto(timeline, interpretarRoteiro(textoDoRoteiro([{ segundos: 6 }])), ensaio(), pasta, wav);

  const x = amostras(wav);
  const [fala, efeito] = [nivel(x, [200, 350], 2.2, 3.8), nivel(x, [2000], 2.2, 3.8)];
  assert.ok(efeito < fala, `efeito ${efeito.toFixed(1)} dB; voz ${fala.toFixed(1)} dB`);
});
