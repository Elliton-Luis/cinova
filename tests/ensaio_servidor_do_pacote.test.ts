// T12, itens 23 e 24: o servidor do pacote do render, com pedidos de verdade.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { get, type IncomingMessage } from 'node:http';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { servirPacote, type ServidorDoPacote } from '../engine/render/servidor_do_pacote.ts';

const pasta = mkdtempSync(path.join(tmpdir(), 'cinova_pacote_'));
writeFileSync(path.join(pasta, 'index.html'), '<p>pacote</p>');
let servidor: ServidorDoPacote;

before(async () => { servidor = await servirPacote(pasta); });
after(async () => {
  await servidor?.fechar();
  rmSync(pasta, { recursive: true, force: true });
});

/** O pedido com o caminho como está, sem o cliente arrumar o endereço. */
const pedir = (caminho: string) => new Promise<IncomingMessage>((ok, erro) => {
  const { hostname, port } = new URL(servidor.url);
  get({ hostname, port, path: caminho, agent: false, headers: { origin: 'http://outra.pagina' }, timeout: 5000 }, (r) => {
    r.resume();
    ok(r);
  }).on('error', erro);
});

test('T12 item 23: endereco malformado recebe 400 e o pedido seguinte funciona', async () => {
  for (const caminho of ['/%ZZ', '/public/%E0%A4%A']) {
    assert.equal((await pedir(caminho)).statusCode, 400, caminho);
  }
  assert.equal((await pedir('/index.html')).statusCode, 200);
});

test('T12 item 24: nenhuma resposta traz Access-Control-Allow-Origin', async () => {
  for (const caminho of ['/index.html', '/nao_ha.png', '/%ZZ']) {
    assert.equal((await pedir(caminho)).headers['access-control-allow-origin'], undefined, caminho);
  }
});
