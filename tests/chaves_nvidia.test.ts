// T09: mais de uma chave da NVIDIA. Sem rede e sem chave real: `fetch` e binários de mentira.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { chmodSync, copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { inspect } from 'node:util';
import { adaptadorNvidia, obterAdaptadorTexto } from '../engine/roteiro/provedores_texto.ts';
import { criarPythonsFalsos } from './python_falso.ts';

const carregarLista = async () => (await import('../engine/ambiente/chaves_nvidia.ts')).listarChavesNvidia;

const UMA = 'zzsegredo_um';
const DUAS = 'zzsegredo_dois';
const TRES = 'zzsegredo_tres';
const MENSAGENS = [{ role: 'user' as const, content: 'oi' }];
const CHAMADAS = [
  { nome: 'listarModelos', rota: '/models', chamar: () => adaptadorNvidia.listarModelos!() },
  { nome: 'gerar', rota: '/chat/completions', chamar: () => adaptadorNvidia.gerar(MENSAGENS, 'modelo_teste') },
];
const sucesso = () => Response.json({ data: [{ id: 'modelo_a' }], choices: [{ message: { content: 'ok' } }] });
const recusa = (status: number) => new Response('{}', { status });

function definirChaves(t: TestContext, valor: string | undefined) {
  const env: NodeJS.ProcessEnv = { ...process.env, NVIDIA_API_KEY: valor };
  if (valor === undefined) delete env.NVIDIA_API_KEY;
  t.mock.property(process, 'env', env);
}

/** `responder` recebe a chave enviada; devolve a lista de cabeçalhos Authorization vistos. */
function simularNvidia(t: TestContext, responder: (chave: string) => Response) {
  const autorizacoes: (string | null)[] = [];
  t.mock.method(globalThis, 'fetch', async (_url: string, req: RequestInit) => {
    const autorizacao = new Headers(req.headers).get('Authorization');
    autorizacoes.push(autorizacao);
    return responder((autorizacao ?? '').replace('Bearer ', ''));
  });
  return autorizacoes;
}

test('T09 comp. 1: separa por virgula, apara espacos, ignora vazias e repetidas, na ordem', async () => {
  const listarChavesNvidia = await carregarLista();

  assert.deepEqual(listarChavesNvidia('a, b,,a'), ['a', 'b']);
  assert.deepEqual(listarChavesNvidia('  c ,a, b ,c, '), ['c', 'a', 'b']);
  assert.deepEqual(listarChavesNvidia('a'), ['a']);
});

test('T09 comp. 1 e 3: sem argumento le a variavel; ausente, vazia ou so virgulas dao lista vazia', async (t) => {
  const listarChavesNvidia = await carregarLista();

  definirChaves(t, ' x , y ');
  assert.deepEqual(listarChavesNvidia(), ['x', 'y']);
  // O Node não restaura a mesma propriedade simulada duas vezes: daqui em diante muda o objeto.
  delete process.env.NVIDIA_API_KEY;
  assert.deepEqual(listarChavesNvidia(), []);
  assert.deepEqual(listarChavesNvidia(''), []);
  assert.deepEqual(listarChavesNvidia(' , ,, '), []);
});

test('T09 comp. 2: com uma chave so o pedido e as mensagens de erro nao mudam', async (t) => {
  for (const { nome, rota, chamar } of CHAMADAS) {
    await t.test(nome, async (t) => {
      definirChaves(t, ` ${UMA} `);
      let resposta = sucesso;
      const autorizacoes = simularNvidia(t, () => resposta());

      await chamar();
      resposta = () => recusa(401);

      await assert.rejects(chamar(), { message: `NVIDIA Build: HTTP 401 ao acessar ${rota}.` });
      assert.deepEqual(autorizacoes, [`Bearer ${UMA}`, `Bearer ${UMA}`]);
    });
  }
});

test('T09 comp. 3: sem chave o provedor nvidia fica indisponivel e nao chama a rede', async (t) => {
  for (const valor of [undefined, '', '   ', ' , ,, ']) {
    await t.test(JSON.stringify(valor) ?? 'ausente', async (t) => {
      definirChaves(t, valor);
      const autorizacoes = simularNvidia(t, sucesso);

      assert.equal(adaptadorNvidia.disponivel(), false);
      for (const { chamar } of CHAMADAS) {
        await assert.rejects(async () => chamar(), { message: 'NVIDIA_API_KEY não configurada.' });
      }
      assert.deepEqual(autorizacoes, []);
    });
  }
});

test('T09 comp. 4: HTTP 401, 402, 403 e 429 passam para a proxima chave, uma por cabecalho', async (t) => {
  for (const { nome, chamar } of CHAMADAS) {
    for (const status of [401, 402, 403, 429]) {
      await t.test(`${nome} ${status}`, async (t) => {
        definirChaves(t, `${UMA}, ${DUAS}`);
        const autorizacoes = simularNvidia(t, (chave) => (chave === DUAS ? sucesso() : recusa(status)));

        await chamar();

        assert.deepEqual(autorizacoes, [`Bearer ${UMA}`, `Bearer ${DUAS}`]);
      });
    }
  }
});

test('T09 comp. 4: cada chamada comeca pela primeira chave e segue a ordem', async (t) => {
  definirChaves(t, `${UMA},${DUAS},${TRES},${UMA}`);
  const autorizacoes = simularNvidia(t, (chave) => (chave === TRES ? sucesso() : recusa(429)));

  const primeiro = await adaptadorNvidia.gerar(MENSAGENS);
  const segundo = await adaptadorNvidia.gerar(MENSAGENS);

  assert.deepEqual([primeiro, segundo], ['ok', 'ok']);
  const volta = [`Bearer ${UMA}`, `Bearer ${DUAS}`, `Bearer ${TRES}`];
  assert.deepEqual(autorizacoes, [...volta, ...volta]);
});

test('T09 comp. 5: outro erro nao troca de chave e sai como hoje', async (t) => {
  const falha = (nome: string) => () => {
    throw Object.assign(new Error('simulada'), { name: nome });
  };
  const casos = [
    { caso: 'HTTP 400', responder: () => recusa(400), mensagem: 'NVIDIA Build: HTTP 400 ao acessar /chat/completions.' },
    { caso: 'HTTP 404', responder: () => recusa(404), mensagem: 'NVIDIA Build: HTTP 404 ao acessar /chat/completions.' },
    { caso: 'HTTP 500', responder: () => recusa(500), mensagem: 'NVIDIA Build: HTTP 500 ao acessar /chat/completions.' },
    { caso: 'tempo limite', responder: falha('TimeoutError'), mensagem: 'NVIDIA Build: tempo limite excedido.' },
    { caso: 'conexao', responder: falha('TypeError'), mensagem: 'NVIDIA Build: falha de conexão.' },
    { caso: 'sem texto', responder: () => Response.json({ choices: [] }), mensagem: 'NVIDIA Build não retornou conteúdo de texto.' },
  ];
  for (const { caso, responder, mensagem } of casos) {
    await t.test(caso, async (t) => {
      definirChaves(t, `${UMA},${DUAS}`);
      const autorizacoes = simularNvidia(t, responder);

      await assert.rejects(adaptadorNvidia.gerar(MENSAGENS), { message: mensagem });
      assert.deepEqual(autorizacoes, [`Bearer ${UMA}`]);
    });
  }
});

test('T09 comp. 6 e Nunca: todas recusadas dao a quantidade e o ultimo codigo, sem vazar chave', async (t) => {
  for (const { nome, rota, chamar } of CHAMADAS) {
    for (const chaves of [[UMA, DUAS], [UMA, DUAS, TRES]]) {
      await t.test(`${nome} com ${chaves.length}`, async (t) => {
        definirChaves(t, chaves.join(','));
        const registros = (['log', 'info', 'warn', 'error', 'debug'] as const).map((m) => t.mock.method(console, m, () => {}));
        const autorizacoes = simularNvidia(t, (chave) => recusa(chave === chaves.at(-1) ? 403 : 401));

        const erro = await chamar().then(() => assert.fail('devia rejeitar'), (e: Error) => e);

        assert.equal(erro.message, `NVIDIA Build: as ${chaves.length} chaves foram recusadas. Última resposta: HTTP 403 ao acessar ${rota}.`);
        assert.equal(autorizacoes.length, chaves.length);
        const visivel = inspect([erro, registros.flatMap((r) => r.mock.calls.map((c) => c.arguments))], { depth: 8 });
        assert.doesNotMatch(visivel, /segredo/);
      });
    }
  }
});

const SEGREDOS = ['NVIDIA_API_KEY', 'HS_IA_CHAVE', 'PEXELS_API_KEY', 'ELEVENLABS_KEYS', 'FREESOUND_API_KEY'];

/** Põe um `agy` ou `opencode` de mentira no PATH, que anota quais segredos recebeu. */
function instalarCliFalsa(t: TestContext, binario: string) {
  const falsos = criarPythonsFalsos(['3.12']);
  t.after(() => falsos.apagar());
  const extensao = process.platform === 'win32' ? '.exe' : '';
  copyFileSync(falsos.env.FAKE_LANCADOR, path.join(falsos.programas, binario + extensao));
  chmodSync(path.join(falsos.programas, binario + extensao), 0o755);
  const roteiro = path.join(falsos.pasta, 'cli_falsa.cjs');
  const anotacao = path.join(falsos.pasta, 'ambiente_recebido.json');
  writeFileSync(roteiro, `
const nomes = ${JSON.stringify([...SEGREDOS, 'VARIAVEL_COMUM'])};
require('node:fs').writeFileSync(${JSON.stringify(anotacao)},
  JSON.stringify(Object.fromEntries(nomes.map((n) => [n, process.env[n] ?? null]))));
console.log(process.argv[3] === 'models' ? 'modelo_a\\tModelo A' : JSON.stringify({ type: 'text', part: { text: 'ok' } }));
`);
  const env: NodeJS.ProcessEnv = { ...process.env, ...falsos.env, FAKE_ROTEIRO: roteiro, VARIAVEL_COMUM: 'passa' };
  delete env.Path;
  env.PATH = falsos.programas;
  for (const nome of SEGREDOS) env[nome] = 'zzsegredo_inventado';
  t.mock.property(process, 'env', env);
  return () => JSON.parse(readFileSync(anotacao, 'utf-8')) as Record<string, string | null>;
}

test('T09 comp. 9: o processo de agy e de opencode nao recebe nenhum segredo', async (t) => {
  const casos = [
    { binario: 'agy', chamar: () => obterAdaptadorTexto('agy').listarModelos!() },
    { binario: 'opencode', chamar: () => obterAdaptadorTexto('opencode').gerar(MENSAGENS) },
  ];
  for (const { binario, chamar } of casos) {
    await t.test(binario, async (t) => {
      const lerRecebido = instalarCliFalsa(t, binario);

      await chamar();

      assert.deepEqual(lerRecebido(), { ...Object.fromEntries(SEGREDOS.map((n) => [n, null])), VARIAVEL_COMUM: 'passa' });
    });
  }
});
