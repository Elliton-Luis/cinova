// T12, item 19: um só servidor para todos os segmentos, fechado no fim. O Remotion é um dublê.
import { PASTA_DADOS_TESTE, rendersPedidos } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const comGancho = globalThis as { aoRenderizar?: (serveUrl: string) => Promise<void> };
const responde = (url: string) => fetch(url, { headers: { connection: 'close' } }).then(() => true, () => false);

/** Renderiza três cenas e devolve o endereço que cada segmento recebeu, com o estado dele na hora. */
async function renderizar(nome: string, falharNo?: number) {
  const { renderizarProjeto2D } = await import('../engine/render/renderizador.ts');
  const cenas = ['a', 'b', 'c'].map((id) => `== ${id} ensaio_frase | 1s | texto="${nome} ${id}"`).join('\n');
  const roteiro = interpretarRoteiro(`titulo: S\nperfil: ensaio_escuro\nfps: 12\n${cenas}\n`);
  const timeline = montarTimelineProjeto(roteiro, carregarPerfil('ensaio_escuro'), { modo: 'sem_voz' }, (s) => s);
  const pasta = path.join(PASTA_DADOS_TESTE, nome);
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  const audio = path.join(pasta, 'voz.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', '3', audio]);

  const segmentos: { url: string; vivo: boolean }[] = [];
  comGancho.aoRenderizar = async (url) => {
    const vez = segmentos.push({ url, vivo: false }) - 1;
    segmentos[vez].vivo = /^http:/.test(url) && await responde(url);
    if (vez === falharNo) throw new Error('segmento quebrado de propósito');
  };
  rendersPedidos.length = 0;
  const erro = await renderizarProjeto2D({
    timeline: { ...timeline, sons: [] }, pastaProjeto: pasta, pastaIntermediarios: path.join(pasta, 'intermediarios'),
    audioFinalWav: audio, saidaMp4: path.join(pasta, 'final.mp4'), modo: 'final',
  }).then(() => undefined, (e: Error) => e);
  return { segmentos, erro };
}

async function conferirServidor(segmentos: { url: string; vivo: boolean }[]): Promise<void> {
  const [{ url }] = segmentos;
  assert.match(url, /^http:\/\/(localhost|127\.0\.0\.1|\[::1\]):\d+/, 'o segmento recebeu uma pasta: o Remotion abre um servidor por vez');
  assert.deepEqual([...new Set(segmentos.map((s) => s.url))], [url], 'mais de um servidor');
  assert.ok(segmentos.every((s) => s.vivo), 'o servidor não respondia durante o segmento');
  assert.equal(await responde(url), false, 'o servidor ficou aberto depois do render');
}

test('T12 item 19: os segmentos usam um so servidor, fechado no fim', async () => {
  const { segmentos, erro } = await renderizar('um_servidor');
  assert.equal(erro, undefined);
  assert.equal(segmentos.length, 3);
  await conferirServidor(segmentos);
});

test('T12 item 19: o servidor fecha tambem quando um segmento falha', async () => {
  const { segmentos, erro } = await renderizar('com_erro', 1);
  assert.match(String(erro?.message), /quebrado de propósito/);
  await conferirServidor(segmentos);
});
