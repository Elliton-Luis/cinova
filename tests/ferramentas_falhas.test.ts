// T54 comp. 6 a 8: falha que escapa, linha do stderr, conversao por JSON e limites do progresso.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import path from 'node:path';
import { test } from 'node:test';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import { ARQUIVO, coletar, criarFerramenta, lerJson, rodar } from './ferramentas_de_teste.ts';

const BASE = [`--entrada=${ARQUIVO}`, '--contagem=5'];
const SEGREDO = 'valor-secreto-9f3a';
const PILHA = /^\s+at |Error:/m;
const codigos = (stdout: string): string[] => lerJson(stdout).erros.map((e: { codigo: string }) => e.codigo);

for (const caso of ['fluxo_com_erro', 'rejeicao_e_espera', 'rejeicao_e_retorna', 'duas_rejeicoes']) {
  test(`comp. 7: ${caso} vira falha_interna, sai 1 sem pilha nem segredo e o processo termina`, () => {
    const filho = path.join(import.meta.dirname, 'ferramentas_filho_de_teste.ts');

    const r = spawnSync(process.execPath, [filho, caso, '--json'], {
      env: { ...process.env, FERRAMENTA_SEGREDO: SEGREDO }, encoding: 'utf-8', timeout: 20_000,
    });

    assert.equal(r.status, 1, `status=${r.status} sinal=${r.signal}\n${r.stdout}\n${r.stderr}`);
    const saida = lerJson(r.stdout);
    assert.equal(saida.ok, false);
    assert.deepEqual(codigos(r.stdout), ['falha_interna']);
    assert.ok(!(r.stdout + r.stderr).includes(SEGREDO), r.stdout + r.stderr);
    assert.doesNotMatch(r.stdout, /\.ts:\d+/);
    assert.doesNotMatch(r.stdout + r.stderr, PILHA);
    assert.match(r.stderr, /^(falha_interna EPIPE em [^\n]*ferramentas_filho_de_teste\.ts:\d+[^\n]*\n)+$/);
  });
}

const EXECUCOES = {
  certa: () => ({ resultado: {} }),
  'com falha': () => {
    throw new Error('quebrou');
  },
};

for (const [caso, executar] of Object.entries(EXECUCOES)) {
  test(`comp. 7: depois de uma execucao ${caso} nao sobra ouvinte de erro no processo`, async () => {
    const contar = () => [process.listenerCount('uncaughtException'), process.listenerCount('unhandledRejection')];
    const antes = contar();
    const { ferramenta } = criarFerramenta(executar);

    await rodar(ferramenta, BASE);

    assert.deepEqual(contar(), antes);
  });
}

const DIFICEIS = () => ({ resultado: { a: NaN, b: undefined, c: new Date(Date.UTC(2026, 0, 2)), d: {} } });

test('comp. 6: --json converte NaN, undefined, Date e objeto vazio como o JSON', async () => {
  const { ferramenta } = criarFerramenta(DIFICEIS);

  const r = await rodar(ferramenta, [...BASE, '--json']);

  assert.equal(r.codigo, 0, r.stdout);
  assert.deepEqual(lerJson(r.stdout).resultado, { a: null, c: '2026-01-02T00:00:00.000Z', d: {} });
});

test('comp. 6: o texto traz os mesmos dados convertidos do --json', async () => {
  const { ferramenta } = criarFerramenta(DIFICEIS);

  const r = await rodar(ferramenta, BASE);

  assert.equal(r.codigo, 0, r.stdout);
  assert.match(r.stdout, /^a\b.*null/m);
  assert.match(r.stdout, /^c\b.*2026-01-02T00:00:00\.000Z/m);
  assert.match(r.stdout, /^d\b/m);
  assert.doesNotMatch(r.stdout, /^b\b|NaN|undefined/m);
});

const comCiclo = () => {
  const resultado: Record<string, unknown> = {};
  resultado.eu = resultado;
  return { resultado };
};
const SEM_CONVERSAO = { 'com ciclo': comCiclo, ausente: () => ({}) as { resultado: object } };

for (const [caso, executar] of Object.entries(SEM_CONVERSAO)) {
  for (const extras of [['--json'], []]) {
    test(`comp. 6 e 7: resultado ${caso} vira falha_interna ${extras.join('')}`, async () => {
      const { ferramenta } = criarFerramenta(executar);

      const r = await rodar(ferramenta, [...BASE, ...extras]);

      assert.equal(r.codigo, 1, r.stdout);
      assert.ok(r.stdout.includes('falha_interna'), r.stdout);
      if (extras.length) assert.deepEqual(codigos(r.stdout), ['falha_interna']);
    });
  }
}

// Quatro chamadas aninhadas: a pilha tem mais de 3 locais do repositorio.
const nivel4 = (erro: Error): never => {
  Error.captureStackTrace(erro);
  throw erro;
};
const nivel3 = (erro: Error) => nivel4(erro);
const nivel2 = (erro: Error) => nivel3(erro);
const nivel1 = (erro: Error) => nivel2(erro);

async function falhar(erro: Error) {
  const { ferramenta } = criarFerramenta(() => nivel1(erro));
  return rodar(ferramenta, [...BASE, '--json']);
}

test('comp. 7: o stderr traz uma linha com o codigo do sistema e ate 3 locais, sem a mensagem', async () => {
  const r = await falhar(Object.assign(new Error(`quebrou com ${SEGREDO}`), { code: 'ENOENT' }));

  assert.match(r.stderr, /^falha_interna ENOENT em [^\n]*ferramentas_falhas\.test\.ts:\d+[^\n]*\n$/);
  assert.equal(r.stderr.match(/\.ts:\d+/g)?.length, 3, r.stderr);
  assert.doesNotMatch(r.stderr, /quebrou|node:|node_modules/);
  assert.ok(!(r.stdout + r.stderr).includes(SEGREDO), r.stdout + r.stderr);
});

test('comp. 7: mensagem que imita um local do repositorio nao vai para o stderr', async () => {
  const falso = path.resolve(import.meta.dirname, '..', 'cabine', `${SEGREDO}.ts`);
  const mensagem = `cabine/x.ts:1:1 ${SEGREDO}\n    at cabine/x.ts:1:1\n    at ${falso}:1:1`;

  const r = await falhar(new Error(mensagem));

  assert.equal(r.codigo, 1);
  assert.match(r.stderr, /^falha_interna [^\n]*ferramentas_falhas\.test\.ts:\d+[^\n]*\n$/);
  assert.ok(!(r.stdout + r.stderr).includes(SEGREDO), r.stdout + r.stderr);
  assert.doesNotMatch(r.stderr, /x\.ts/);
});

async function informar(...valores: number[]) {
  let relogio = 1_000_000;
  const c = coletar(() => (relogio += 5000));
  const { ferramenta } = criarFerramenta((_entrada, contexto) => {
    for (const valor of valores) contexto.progresso(valor);
    return { resultado: {} };
  });
  await executarFerramenta(ferramenta, BASE, c.saidas);
  return c.stderr();
}

for (const valor of [NaN, Infinity, -Infinity]) {
  test(`comp. 8: progresso ${valor} e ignorado`, async () => {
    assert.equal(await informar(valor), '');
  });
}

test('comp. 8: valor nao finito nao gasta a janela de 5 s', async () => {
  const c = coletar(() => 1_000_000);
  const { ferramenta } = criarFerramenta((_entrada, contexto) => {
    contexto.progresso(NaN);
    contexto.progresso(40);
    return { resultado: {} };
  });

  await executarFerramenta(ferramenta, BASE, c.saidas);

  assert.equal(c.stderr(), 'progresso 40%\n');
});

for (const [valor, linha] of [[-5, 'progresso 0%\n'], [0, 'progresso 0%\n'], [100, 'progresso 100%\n'], [140, 'progresso 100%\n']] as const) {
  test(`comp. 8: progresso ${valor} sai como ${linha.trim()}`, async () => {
    assert.equal(await informar(valor), linha);
  });
}
