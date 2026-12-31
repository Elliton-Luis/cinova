// T54 comp. 5 a 8 e 10: formato da saida, codigos, falhas, progresso e tamanho.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import { FalhaDaFerramenta } from '../cabine/ferramentas/falha.ts';
import { ARQUIVO, coletar, criarFerramenta, lerJson, rodar } from './ferramentas_de_teste.ts';

const BASE = [`--entrada=${ARQUIVO}`, '--contagem=5'];
const LIMITE = 4000;
/** Resultado cujo JSON tem exatamente `tamanho` caracteres. */
const resultadoDe = (tamanho: number) => ({ t: 'a'.repeat(tamanho - JSON.stringify({ t: '' }).length) });

test('comp. 5: certo com --json e um objeto so, em uma linha', async () => {
  const { ferramenta } = criarFerramenta();

  const r = await rodar(ferramenta, [...BASE, '--json']);

  assert.equal(r.codigo, 0);
  assert.deepEqual(lerJson(r.stdout), {
    ok: true,
    ferramenta: 'medir_mentira',
    resultado: { volume: -14 },
    avisos: ['fala baixa'],
    proximo: 'reduzir o ruido',
  });
});

test('comp. 6: sem --json o certo traz o mesmo conteudo em linhas, sem JSON', async () => {
  const { ferramenta } = criarFerramenta();

  const r = await rodar(ferramenta, BASE);

  assert.equal(r.codigo, 0);
  for (const trecho of ['volume', '-14', 'fala baixa', 'reduzir o ruido']) {
    assert.ok(r.stdout.includes(trecho), `falta "${trecho}" em: ${r.stdout}`);
  }
  assert.ok(!r.stdout.trimStart().startsWith('{'), r.stdout);
});

test('comp. 6: sem --json o errado traz o motivo e a correcao do --json', async () => {
  const { ferramenta } = criarFerramenta();
  const args = [`--entrada=${ARQUIVO}`, '--contagem=48'];
  const [erro] = lerJson((await rodar(ferramenta, [...args, '--json'])).stdout).erros;

  const r = await rodar(ferramenta, args);

  assert.equal(r.codigo, 2);
  assert.equal(r.stdout, `erro valor_invalido: ${erro.motivo} Como corrigir: ${erro.como_corrigir}\n`);
  assert.equal(r.stderr, '');
});

const FALHAS = {
  'excecao sincrona': () => {
    throw new Error(`quebrou com ${process.env.FERRAMENTA_SEGREDO}`);
  },
  'promessa recusada': async () => {
    throw new Error(`quebrou com ${process.env.FERRAMENTA_SEGREDO}`);
  },
};

for (const [caso, executar] of Object.entries(FALHAS)) {
  for (const extras of [['--json'], []]) {
    test(`comp. 7: ${caso} ${extras.join('')} vira falha_interna, sai 1, sem pilha nem segredo`, async () => {
      process.env.FERRAMENTA_SEGREDO = 'valor-secreto-9f3a';
      const { ferramenta } = criarFerramenta(executar);

      const r = await rodar(ferramenta, [...BASE, ...extras]);

      assert.equal(r.codigo, 1);
      assert.ok(r.stdout.includes('falha_interna'), r.stdout);
      assert.ok(!(r.stdout + r.stderr).includes('valor-secreto-9f3a'), r.stdout + r.stderr);
      assert.doesNotMatch(r.stdout, /\bat .+:\d+:\d+|\.ts:\d+/);
      if (extras.length) {
        const saida = lerJson(r.stdout);
        assert.equal(saida.ok, false);
        assert.deepEqual(saida.erros.map((e: { codigo: string }) => e.codigo), ['falha_interna']);
      }
    });
  }
}

test('comp. 7: falha prevista sai com o codigo, o motivo e a correcao dela, e saida 1', async () => {
  const { ferramenta } = criarFerramenta(async () => {
    throw new FalhaDaFerramenta('audio_mudo', 'O audio nao tem som.', 'Grave de novo.');
  });

  const r = await rodar(ferramenta, [...BASE, '--json']);

  assert.equal(r.codigo, 1);
  assert.deepEqual(lerJson(r.stdout), {
    ok: false,
    ferramenta: 'medir_mentira',
    erros: [{ codigo: 'audio_mudo', motivo: 'O audio nao tem som.', como_corrigir: 'Grave de novo.' }],
  });
});

test('comp. 8: o progresso vai so para o stderr, no formato "progresso 40%"', async () => {
  const { ferramenta } = criarFerramenta(async (_entrada, contexto) => {
    contexto.progresso(40);
    return { resultado: {} };
  });

  const r = await rodar(ferramenta, [...BASE, '--json']);

  assert.equal(r.codigo, 0, r.stdout);
  assert.match(r.stderr, /^progresso 40%\n?$/);
  lerJson(r.stdout);
  assert.ok(!r.stdout.includes('progresso'), r.stdout);
});

test('comp. 8: no maximo uma linha a cada 5 s, contados da ultima linha', async () => {
  let relogio = 0;
  const c = coletar(() => relogio);
  const linhas: number[] = [];
  const { ferramenta } = criarFerramenta(async (_entrada, contexto) => {
    for (const instante of [0, 1000, 4999, 5000, 9999, 12000, 16999, 17000]) {
      relogio = 1_000_000 + instante;
      contexto.progresso(10);
      linhas.push(c.stderr().match(/progresso \d+%/g)?.length ?? 0);
    }
    return { resultado: {} };
  });

  await executarFerramenta(ferramenta, BASE, c.saidas);

  assert.deepEqual(linhas, [1, 1, 1, 2, 2, 3, 3, 4]);
});

for (const extras of [['--json'], []]) {
  test(`comp. 10: resultado de 4.000 caracteres passa ${extras.join('')}`, async () => {
    const { ferramenta } = criarFerramenta(async () => ({ resultado: resultadoDe(LIMITE) }));

    const r = await rodar(ferramenta, [...BASE, ...extras]);

    assert.equal(r.codigo, 0, r.stdout.slice(0, 300));
  });

  test(`comp. 10: resultado de 4.001 caracteres e falha_interna e nao sai ${extras.join('')}`, async () => {
    const { ferramenta } = criarFerramenta(async () => ({ resultado: resultadoDe(LIMITE + 1) }));

    const r = await rodar(ferramenta, [...BASE, ...extras]);

    assert.equal(r.codigo, 1);
    assert.ok(r.stdout.includes('falha_interna'), r.stdout.slice(0, 300));
    assert.ok(!r.stdout.includes('a'.repeat(200)));
  });
}
