// T14 "Nunca": com o índice ilegível, a Cabine mostra os projetos com o aviso e o render segue.
import { dublarRede, desligarServidor, imagemPng, ligarServidor, pedir, projeto } from './cabine_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { after, before, test } from 'node:test';
import { ARQ_INDICE_ASSETS } from '../engine/caminhos.ts';
import { buscarImagens } from '../engine/midia/imagens.ts';

const CORTADO = '{"versao":1,"itens":[{"id":';
const CITA_O_INDICE = /assets[\\/]+indice\.json/;

dublarRede((url) => {
  if (url.hostname === 'fotos.teste') return imagemPng();
  if (url.hostname !== 'commons.wikimedia.org') return Response.json({});
  const info = {
    url: 'https://fotos.teste/farol.png', mime: 'image/png', width: 1600, height: 900,
    extmetadata: { LicenseShortName: { value: 'CC0' } },
  };
  return Response.json({ query: { pages: { 1: { pageid: 1, title: 'File:farol.png', imageinfo: [info] } } } });
});

// Os textos dos perfis citam o índice; o aviso tem de vir de outra parte da resposta.
const semPerfis = (json: Record<string, unknown>) => JSON.stringify({ ...json, perfis: undefined });

before(ligarServidor);
after(desligarServidor);

async function ouvindoOTerminal<T>(acao: () => Promise<T>): Promise<{ resultado: T; terminal: string }> {
  let terminal = '';
  const metodos = ['log', 'info', 'warn', 'error'] as const;
  const originais = metodos.map((m) => console[m]);
  const stderr = process.stderr.write;
  for (const m of metodos) console[m] = (...partes: unknown[]) => { terminal += `${partes.join(' ')}\n`; };
  process.stderr.write = ((texto: string | Uint8Array) => { terminal += String(texto); return true; }) as typeof stderr;
  try {
    return { resultado: await acao(), terminal };
  } finally {
    metodos.forEach((m, n) => { console[m] = originais[n]; });
    process.stderr.write = stderr;
  }
}

test('T14 Nunca: /api/estado responde 200 com os projetos e o aviso do indice ilegivel', async () => {
  const m = await projeto.criar('Com indice ruim', ['== a doc_citacao | 1s | texto="Frase"']);
  writeFileSync(ARQ_INDICE_ASSETS, CORTADO);

  const r = await pedir('GET', '/api/estado');

  assert.equal(r.status, 200, r.texto);
  assert.ok(r.json.projetos.some((p: { id: string }) => p.id === m.id), r.texto);
  assert.match(semPerfis(r.json), CITA_O_INDICE);
  assert.equal(readFileSync(ARQ_INDICE_ASSETS, 'utf-8'), CORTADO);
});

test('T14 Nunca: /api/estado com o indice sao nao traz o aviso', async () => {
  writeFileSync(ARQ_INDICE_ASSETS, JSON.stringify({ versao: 1, itens: [] }));

  const r = await pedir('GET', '/api/estado');

  assert.equal(r.status, 200, r.texto);
  assert.doesNotMatch(semPerfis(r.json), CITA_O_INDICE);
});

test('T14 Nunca: a busca de imagem com indice ilegivel avisa no terminal e tenta a fonte seguinte', async () => {
  writeFileSync(ARQ_INDICE_ASSETS, CORTADO);

  const { resultado, terminal } = await ouvindoOTerminal(() => buscarImagens('farol', 1));

  assert.deepEqual(resultado.map((r) => r.provedor), ['wikimedia']);
  assert.match(terminal, CITA_O_INDICE);
  assert.equal(readFileSync(ARQ_INDICE_ASSETS, 'utf-8'), CORTADO);
});

test('T14 Nunca: o render com busca_imagem e indice ilegivel avisa e usa a fonte seguinte', async () => {
  const m = await projeto.criar('Render com indice ruim', ['== a doc_foto_cheia | 1s | busca_imagem="farol"']);
  writeFileSync(ARQ_INDICE_ASSETS, CORTADO);

  const { resultado, terminal } = await ouvindoOTerminal(() => projeto.imagensRenderizadas(m));

  assert.match(String(resultado.a), /^originais\/imagens\/a_[0-9a-f]+\.png$/);
  assert.match(terminal, CITA_O_INDICE);
  assert.equal(readFileSync(ARQ_INDICE_ASSETS, 'utf-8'), CORTADO);
});
