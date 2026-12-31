// T58 comp. 6 a 9: nunca pagar duas vezes. Cada caso conta os envios que o servidor recebeu.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdirSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { createServer } from 'node:net';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { test } from 'node:test';
import { criarAudioTranscrever } from '../cabine/ferramentas/audio_transcrever.ts';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import {
  CHAVE, conferirCerto, criarAudio, esperarAte, guardadas, marcas, pastaDaLive, refazerSom, subirFilho, subirServidor,
  transcrever,
} from './audio_transcrever_de_teste.ts';

const PRAZO = { timeout: 60_000 };
const lerMarca = (audio: string) => JSON.parse(readFileSync(marcas(audio)[0]!, 'utf-8'));

test('comp. 6: a marca existe antes do envio e recebe o numero do trabalho depois do 201', PRAZO, async () => {
  const audio = criarAudio();
  let noEnvio: { estado?: string; pid?: number } = {};
  let naConsulta = '';
  const s = await subirServidor({
    envio: () => {
      noEnvio = marcas(audio).length ? lerMarca(audio) : {};
      return { status: 201, corpo: { id: 'trabalho-numero-77' } };
    },
    estado: () => {
      naConsulta = marcas(audio).length ? readFileSync(marcas(audio)[0]!, 'utf-8') : '';
      return { corpo: { status: 'done' } };
    },
  });

  conferirCerto(await transcrever(s.base, audio));

  assert.equal(noEnvio.estado, 'enviando');
  assert.equal(noEnvio.pid, process.pid);
  assert.ok(naConsulta.includes('trabalho-numero-77'), naConsulta);
});

const INCERTOS = {
  '500 no envio': { status: 500, corpo: { detail: 'x' } },
  '503 no envio': { status: 503, corpo: 'fora do ar' },
  '201 que nao e JSON': { status: 201, corpo: '<html>' },
  '201 sem o numero': { status: 201, corpo: {} },
  'queda da conexao no envio': { derrubar: true },
};

for (const [caso, resposta] of Object.entries(INCERTOS)) {
  test(`comp. 8: ${caso} da envio_incerto nas duas chamadas, guarda a marca e nao reenvia`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ envio: () => resposta });

    const primeira = await transcrever(s.base, audio);
    const segunda = await transcrever(s.base, audio);

    assert.equal(primeira.erro, 'envio_incerto', primeira.stdout);
    assert.equal(marcas(audio).length, 1);
    assert.equal(segunda.erro, 'envio_incerto', segunda.stdout);
    assert.equal(s.envios(), 1);
  });
}

test('comp. 7 e 8: depois de uma queda em outro processo, a chamada seguinte da envio_incerto sem rede', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ derrubar: true }) });
  await subirFilho(s.base, audio).fim;

  const r = await transcrever(s.base, audio);

  assert.equal(r.erro, 'envio_incerto', r.stdout);
  assert.equal(s.pedidos.length, 1);
});

test('comp. 7: processo morto depois da marca da envio_incerto; apagada a marca, envia de novo', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ calar: true }) });
  const { filho, fim } = subirFilho(s.base, audio);
  await esperarAte(() => s.envios() === 1, 'o envio do filho');
  filho.kill('SIGKILL');
  await fim;

  const morto = await transcrever(s.base, audio);

  assert.equal(morto.erro, 'envio_incerto', morto.stdout);
  assert.equal(s.pedidos.length, 1);
  const { como_corrigir } = morto.saida.erros[0];
  assert.match(como_corrigir, /Speechmatics/);
  assert.match(como_corrigir, /usu[aá]rio/i);
  assert.match(como_corrigir, /apag/i);
  // T61 item 10: a marca pode ter vindo de outro computador.
  assert.match(como_corrigir, /outro computador/i);
  assert.match(como_corrigir, /palavras/i);
  rmSync(marcas(audio)[0]!);
  s.roteiro.envio = () => ({ status: 201, corpo: { id: 'job-2' } });
  conferirCerto(await transcrever(s.base, audio));
  assert.equal(s.envios(), 2);
});

test('comp. 7: marca de outro processo vivo da em_andamento e nao envia', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ calar: true }) });
  const { filho, fim } = subirFilho(s.base, audio);
  await esperarAte(() => s.envios() === 1, 'o envio do filho');

  const r = await transcrever(s.base, audio);

  assert.equal(r.erro, 'em_andamento', r.stdout);
  const { motivo, como_corrigir } = r.saida.erros[0];
  assert.ok(`${motivo} ${como_corrigir}`.includes(realpathSync.native(marcas(audio)[0]!)), r.stdout);
  assert.equal(s.pedidos.length, 1);
  filho.kill('SIGKILL');
  await fim;
});

test('comp. 6: duas chamadas juntas no mesmo processo fazem um envio so', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({
    envio: async () => {
      await new Promise((ok) => setTimeout(ok, 500));
      return { status: 201, corpo: { id: 'job-1' } };
    },
  });

  const respostas = await Promise.all([transcrever(s.base, audio), transcrever(s.base, audio)]);

  assert.equal(s.envios(), 1);
  assert.deepEqual(respostas.map((r) => r.erro ?? 'ok').sort(), ['em_andamento', 'ok']);
});

test('comp. 6: dois processos juntos fazem um envio so', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({
    envio: async () => {
      await new Promise((ok) => setTimeout(ok, 1500));
      return { status: 201, corpo: { id: 'job-1' } };
    },
  });

  await Promise.all([subirFilho(s.base, audio).fim, subirFilho(s.base, audio).fim]);

  assert.equal(s.envios(), 1);
});

for (const status of [400, 401, 403, 422]) {
  test(`comp. 8 e 11: ${status} no envio tira a marca, e a chamada seguinte envia`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ envio: () => ({ status, corpo: { error: 'corpo-do-servico' } }) });

    const recusada = await transcrever(s.base, audio);

    assert.notEqual(recusada.codigo, 0);
    assert.equal(recusada.erro, status === 401 || status === 403 ? 'chave_recusada' : 'envio_recusado', recusada.stdout);
    assert.deepEqual(marcas(audio), []);
    assert.equal(s.envios(), 1);
    s.roteiro.envio = () => ({ status: 201, corpo: { id: 'job-2' } });
    conferirCerto(await transcrever(s.base, audio));
    assert.equal(s.envios(), 2);
  });
}

test('comp. 8: conexao recusada tira a marca, e a chamada seguinte envia uma vez', PRAZO, async () => {
  const audio = criarAudio();
  const vago = createServer();
  await new Promise<void>((ok) => vago.listen(0, '127.0.0.1', ok));
  const porta = (vago.address() as AddressInfo).port;
  await new Promise((ok) => vago.close(ok));

  const recusada = await transcrever(`http://127.0.0.1:${porta}/v2`, audio);

  assert.notEqual(recusada.codigo, 0);
  assert.notEqual(recusada.erro, 'envio_incerto', recusada.stdout);
  assert.deepEqual(marcas(audio), []);
  const s = await subirServidor();
  conferirCerto(await transcrever(s.base, audio));
  assert.equal(s.envios(), 1);
});

const PERDIDOS = [
  { caso: 'rejected', resposta: { corpo: { job: { status: 'rejected' } } }, codigo: /^trabalho_recusado$/ },
  { caso: 'deleted', resposta: { corpo: { status: 'deleted' } }, codigo: /^trabalho_(recusado|perdido)$/ },
  { caso: 'expired', resposta: { corpo: { job: { status: 'expired' } } }, codigo: /^trabalho_(recusado|perdido)$/ },
  { caso: '404', resposta: { status: 404 }, codigo: /^trabalho_perdido$/ },
];

for (const { caso, resposta, codigo } of PERDIDOS) {
  test(`comp. 9: trabalho ${caso} apaga a marca, nao reenvia sozinho e a proxima chamada envia`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ estado: () => resposta });

    const r = await transcrever(s.base, audio);

    assert.match(String(r.erro), codigo, r.stdout);
    if (r.erro === 'trabalho_perdido') assert.match(r.saida.erros[0].como_corrigir, /outro computador/i);
    assert.equal(s.envios(), 1);
    assert.deepEqual(marcas(audio), []);
    assert.deepEqual(guardadas(audio), []);
    s.roteiro.estado = () => ({ corpo: { status: 'done' } });
    conferirCerto(await transcrever(s.base, audio));
    assert.equal(s.envios(), 2);
  });
}

test('comp. 4 e 12: depois de 30 min da demorou; a chamada seguinte so consulta o mesmo trabalho', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ estado: () => ({ corpo: { job: { status: 'running' } } }) });

  const demorada = await transcrever(s.base, audio);

  assert.equal(demorada.erro, 'demorou', demorada.stdout);
  assert.deepEqual([...new Set(demorada.esperas)], [5000]);
  const total = demorada.esperas.reduce((a, b) => a + b, 0);
  assert.ok(total >= 1_795_000 && total <= 1_805_000, `esperou ${total} ms`);
  assert.equal(marcas(audio).length, 1);

  const antes = s.pedidos.length;
  const semEnviar = conferirCerto(await transcrever(s.base, audio, [], null));
  assert.equal(s.pedidos.length, antes);
  assert.equal(semEnviar.pendente, true);

  s.roteiro.estado = () => ({ corpo: { job: { status: 'done' } } });
  conferirCerto(await transcrever(s.base, audio));
  assert.equal(s.envios(), 1);
  assert.deepEqual(s.trilha().slice(antes), ['GET /v2/jobs/job-1', 'GET /v2/jobs/job-1/transcript?format=json-v2', 'DELETE /v2/jobs/job-1']);
  assert.ok(!existsSync(marcas(audio)[0] ?? 'nada'));
});

const FALHAS = {
  '429': { status: 429, corpo: 'corpo-do-servico' },
  '503': { status: 503, corpo: 'corpo-do-servico' },
};

for (const [status, falha] of Object.entries(FALHAS)) {
  test(`comp. 12: tres consultas seguidas com ${status} dao servico_falhou, e a proxima chamada continua`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ estado: () => falha });

    const r = await transcrever(s.base, audio);

    assert.equal(r.erro, 'servico_falhou', r.stdout);
    assert.ok(r.saida.erros[0].motivo.includes(status), r.stdout);
    assert.ok(!(r.stdout + r.stderr).includes('corpo-do-servico'));
    assert.equal(s.pedidos.filter((p) => p.metodo === 'GET').length, 3);
    s.roteiro.estado = () => ({ corpo: { status: 'done' } });
    conferirCerto(await transcrever(s.base, audio));
    assert.equal(s.envios(), 1);
  });
}

test('comp. 12: tres quedas seguidas na consulta dao servico_falhou e a marca fica', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ estado: () => ({ derrubar: true }) });

  const r = await transcrever(s.base, audio);

  assert.equal(r.erro, 'servico_falhou', r.stdout);
  assert.equal(marcas(audio).length, 1);
  assert.equal(s.envios(), 1);
});

test('comp. 12: falhas que nao sao tres seguidas nao param a consulta', PRAZO, async () => {
  const audio = criarAudio();
  const falhas = [1, 2, 4, 5];
  const s = await subirServidor({
    estado: (n) => (falhas.includes(n) ? { status: 503 } : { corpo: { status: n < 6 ? 'running' : 'done' } }),
  });

  conferirCerto(await transcrever(s.base, audio));

  assert.equal(s.envios(), 1);
});

/** Um atalho de arquivo, fora de lives/, que aponta para o som. */
function criarAtalho(audio: string): string {
  const atalho = path.join(PASTA_DADOS_TESTE, 'atalhos', path.basename(pastaDaLive(audio)), 'entrevista.ogg');
  mkdirSync(path.dirname(atalho), { recursive: true });
  symlinkSync(audio, atalho, 'file');
  return atalho;
}

test('comp. 1: depois de um 503 no envio, o mesmo som por um atalho da envio_incerto e nao reenvia', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ status: 503 }) });
  await transcrever(s.base, audio);

  const r = await transcrever(s.base, criarAtalho(audio));

  assert.equal(r.erro, 'envio_incerto', r.stdout);
  assert.equal(s.envios(), 1);
  assert.equal(marcas(audio).length, 1);
});

test('comp. 1 e 2: o atalho leva as mesmas palavras guardadas, sem rede', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();
  const primeira = conferirCerto(await transcrever(s.base, audio));
  const antes = s.pedidos.length;

  const resultado = conferirCerto(await transcrever(s.base, criarAtalho(audio)));

  assert.equal(resultado.repetido, true);
  assert.equal(path.resolve(resultado.palavras), path.resolve(primeira.palavras));
  assert.equal(s.pedidos.length, antes);
});

test('comp. 7: marca ilegivel da envio_incerto, sem rede', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ status: 503 }) });
  await transcrever(s.base, audio);
  writeFileSync(marcas(audio)[0]!, '{"estado":');

  const r = await transcrever(s.base, audio);

  assert.equal(r.erro, 'envio_incerto', r.stdout);
  assert.equal(s.pedidos.length, 1);
  assert.equal(marcas(audio).length, 1);
});

const palavraSolta = '{"type":"word","start_time":0,"end_time":1';
const FORMATOS_ERRADOS = {
  'word sem alternatives': `{"results":[${palavraSolta}}]}`,
  'word sem texto': `{"results":[${palavraSolta},"alternatives":[{"speaker":"S1"}]}]}`,
  'start_time 1e999': '{"results":[{"type":"word","start_time":1e999,"end_time":1,"alternatives":[{"content":"a","speaker":"S1"}]}]}',
  'end_time em texto': '{"results":[{"type":"word","start_time":0,"end_time":"1","alternatives":[{"content":"a","speaker":"S1"}]}]}',
};

for (const [caso, corpo] of Object.entries(FORMATOS_ERRADOS)) {
  test(`comp. 9: ${caso} da servico_falhou, sem gravar nem apagar, e a marca fica`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ texto: () => ({ corpo }) });

    const r = await transcrever(s.base, audio);

    assert.equal(r.erro, 'servico_falhou', r.stdout);
    assert.deepEqual(guardadas(audio), []);
    assert.equal(marcas(audio).length, 1);
    assert.equal(s.pedidos.filter((p) => p.metodo === 'DELETE').length, 0);
    s.roteiro.texto = () => ({ corpo: { results: [] } });
    conferirCerto(await transcrever(s.base, audio));
    assert.equal(s.envios(), 1);
  });
}

test('comp. 6: marca criada por outro entre a consulta e o envio nao e sobrescrita', PRAZO, async () => {
  const audio = criarAudio();
  let arquivo = '';
  const s = await subirServidor({
    envio: () => {
      arquivo = marcas(audio)[0]!;
      return { status: 400 };
    },
  });
  await transcrever(s.base, audio);
  const alheia = JSON.stringify({ estado: 'enviando', pid: process.ppid });
  const ferramenta = criarAudioTranscrever({
    enderecoBase: s.base,
    // A chave e lida depois de a ferramenta procurar a marca e antes de enviar.
    lerChave: () => {
      writeFileSync(arquivo, alheia);
      return CHAVE;
    },
    esperar: async () => {},
    agora: () => 0,
  });
  let stdout = '';

  await executarFerramenta(ferramenta, [`--audio=${audio}`, '--enviar', '--json'], {
    stdout: (t) => void (stdout += t), stderr: () => {},
  });

  assert.equal(JSON.parse(stdout).erros?.[0].codigo, 'em_andamento', stdout);
  assert.equal(s.envios(), 1);
  assert.equal(readFileSync(arquivo, 'utf-8'), alheia);
});

test('T61 item 9: com o envio incerto, o som refeito com outros bytes nao envia de novo', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ envio: () => ({ status: 503 }) });
  await transcrever(s.base, audio);
  refazerSom(audio, 999);

  const r = await transcrever(s.base, audio);

  assert.equal(r.erro, 'envio_incerto', r.stdout);
  assert.equal(s.envios(), 1);
  assert.equal(marcas(audio).length, 1);
});
