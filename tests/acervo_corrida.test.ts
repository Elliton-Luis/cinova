// T14 corrida em par: outra gravação acontece enquanto o `medir` mede; nada se perde.
import { PASTA_DADOS_TESTE, ARQ_INDICE_ASSETS, cli, fichaDe, gravarIndice, imagem, musica } from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';

const SINAL = path.join(PASTA_DADOS_TESTE, 'gravou_no_meio');

// Roda dentro da CLI: antes da primeira medida, grava no índice como faria um segundo processo.
const SEGUNDO_ESCRITOR = `
import childProcess from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

const indice = ${JSON.stringify(ARQ_INDICE_ASSETS)};
const sinal = ${JSON.stringify(SINAL)};
function gravarNoMeio(comando) {
  if (!/ff(mpeg|probe)/.test(String(comando)) || existsSync(sinal)) return;
  const lido = JSON.parse(readFileSync(indice, 'utf-8'));
  for (const item of lido.itens) item.ficha = { ...item.ficha, titulo: 'gravado no meio' };
  writeFileSync(indice, JSON.stringify(lido, null, 2));
  writeFileSync(sinal, '1');
}
for (const nome of ['spawn', 'spawnSync', 'execFile', 'execFileSync', 'exec', 'execSync']) {
  const original = childProcess[nome];
  childProcess[nome] = (...p) => { gravarNoMeio(p[0]); return original(...p); };
}
syncBuiltinESMExports();
`;

test('T14 corrida em par: o medir le o indice de novo antes de gravar', () => {
  const foto = imagem('foto');
  const faixa = musica('faixa');
  gravarIndice([foto, faixa]);
  const gancho = path.join(PASTA_DADOS_TESTE, 'segundo_escritor.mjs');
  writeFileSync(gancho, SEGUNDO_ESCRITOR);
  const opcoesAntes = process.env.NODE_OPTIONS;
  process.env.NODE_OPTIONS = `${opcoesAntes ?? ''} --import=${pathToFileURL(gancho).href}`;

  const r = cli('acervo', 'medir');
  process.env.NODE_OPTIONS = opcoesAntes ?? '';

  assert.equal(r.status, 0, r.saida);
  assert.ok(existsSync(SINAL), 'o medir não chamou ffmpeg nem ffprobe');
  assert.equal(fichaDe(foto.id).titulo, 'gravado no meio');
  assert.equal(fichaDe(faixa.id).titulo, 'gravado no meio');
  assert.equal(Number(fichaDe(foto.id).largura), 64);
  assert.ok(Number(fichaDe(faixa.id).duracao_s) > 2);
});
