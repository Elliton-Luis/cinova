// T54 comp. 1 a 4: declaracao, leitura dos parametros e recusa da entrada errada.
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { validarEntrada } from '../cabine/ferramentas/validar_entrada.ts';
import { ARQUIVO, criarFerramenta, lerJson, PASTA, rodar } from './ferramentas_de_teste.ts';

const BASE = [`--entrada=${ARQUIVO}`, '--contagem=5', '--json'];
const codigos = (stdout: string): string[] => lerJson(stdout).erros.map((e: { codigo: string }) => e.codigo);

test('comp. 1, 2 e 3: entrada certa executa uma vez, com os tipos e os padroes', async () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const r = await rodar(ferramenta, BASE);

  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  assert.equal(chamadas.length, 1);
  const e = chamadas[0]!;
  assert.equal(path.resolve(String(e.entrada)), path.resolve(ARQUIVO));
  assert.equal(e.contagem, 5);
  assert.equal(e.ganho, 1.5);
  assert.equal(e.modo, 'suave');
  assert.equal(e.simular, false);
});

test('comp. 3: valores dados substituem os padroes, e o texto aceita "="', async () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const r = await rodar(ferramenta, [...BASE, '--ganho=-2.5', '--modo=forte', '--titulo=a = b']);

  assert.equal(r.codigo, 0, r.stdout);
  assert.equal(chamadas[0]!.ganho, -2.5);
  assert.equal(chamadas[0]!.modo, 'forte');
  assert.equal(chamadas[0]!.titulo, 'a = b');
});

for (const [argumento, esperado] of [['--simular', true], ['--simular=sim', true], ['--simular=nao', false]] as const) {
  test(`comp. 3: sim_nao aceita ${argumento}`, async () => {
    const { ferramenta, chamadas } = criarFerramenta();

    const r = await rodar(ferramenta, [...BASE, argumento]);

    assert.equal(r.codigo, 0, r.stdout);
    assert.equal(chamadas[0]!.simular, esperado);
  });
}

for (const limite of [3, 47]) {
  test(`comp. 4: o proprio limite ${limite} e aceito`, async () => {
    const { ferramenta, chamadas } = criarFerramenta();

    const r = await rodar(ferramenta, [`--entrada=${ARQUIVO}`, `--contagem=${limite}`, '--json']);

    assert.equal(r.codigo, 0, r.stdout);
    assert.equal(chamadas[0]!.contagem, limite);
  });
}

test('comp. 3: parametro por posicao nao executa e sai com 2', async () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const r = await rodar(ferramenta, [...BASE, 'sobra.wav']);

  assert.equal(r.codigo, 2, r.stdout);
  assert.deepEqual(codigos(r.stdout), ['parametro_desconhecido']);
  assert.equal(chamadas.length, 0);
});

const SEM_ARQUIVO = path.join(PASTA, 'sumiu.wav');
const CERTOS = [`--entrada=${ARQUIVO}`, '--contagem=5'];
const RECUSAS: { caso: string; args: string[]; codigo: string; contem: string[] }[] = [
  { caso: 'abaixo do minimo', args: [`--entrada=${ARQUIVO}`, '--contagem=2'], codigo: 'valor_invalido', contem: ['3'] },
  { caso: 'acima do maximo', args: [`--entrada=${ARQUIVO}`, '--contagem=48'], codigo: 'valor_invalido', contem: ['47'] },
  { caso: 'inteiro com fracao', args: [`--entrada=${ARQUIVO}`, '--contagem=4.5'], codigo: 'valor_invalido', contem: [] },
  { caso: 'numero com virgula', args: [...CERTOS, '--ganho=2,5'], codigo: 'valor_invalido', contem: [] },
  { caso: 'parametro repetido', args: [...CERTOS, '--contagem=6'], codigo: 'valor_invalido', contem: [] },
  { caso: 'texto vazio', args: [...CERTOS, '--titulo='], codigo: 'valor_invalido', contem: [] },
  { caso: 'numero que e texto', args: [...CERTOS, '--ganho=alto'], codigo: 'valor_invalido', contem: [] },
  { caso: 'numero vazio', args: [...CERTOS, '--ganho='], codigo: 'valor_invalido', contem: [] },
  { caso: 'opcao fora da lista', args: [...CERTOS, '--modo=medio'], codigo: 'valor_invalido', contem: ['suave', 'forte'] },
  { caso: 'sim_nao com outro valor', args: [...CERTOS, '--simular=talvez'], codigo: 'valor_invalido', contem: [] },
  { caso: 'obrigatorio ausente', args: [`--entrada=${ARQUIVO}`], codigo: 'parametro_faltando', contem: ['contagem'] },
  { caso: 'nome parecido', args: [...CERTOS, '--titulu=x'], codigo: 'parametro_desconhecido', contem: ['titulo'] },
  { caso: 'arquivo que nao existe', args: [`--entrada=${SEM_ARQUIVO}`, '--contagem=5'], codigo: 'arquivo_nao_encontrado', contem: [] },
];

for (const { caso, args, codigo, contem } of RECUSAS) {
  test(`comp. 4, 5 e 7: ${caso} da ${codigo}, sai com 2 e nao executa`, async () => {
    const { ferramenta, chamadas } = criarFerramenta();

    const r = await rodar(ferramenta, [...args, '--json']);

    assert.equal(r.codigo, 2, r.stdout);
    assert.equal(chamadas.length, 0);
    const saida = lerJson(r.stdout);
    assert.deepEqual(Object.keys(saida).sort(), ['erros', 'ferramenta', 'ok']);
    assert.equal(saida.ok, false);
    assert.equal(saida.ferramenta, 'medir_mentira');
    assert.deepEqual(codigos(r.stdout), [codigo]);
    const [erro] = saida.erros;
    assert.deepEqual(Object.keys(erro).sort(), ['codigo', 'como_corrigir', 'motivo']);
    assert.ok(erro.motivo && erro.como_corrigir);
    const texto = `${erro.motivo} ${erro.como_corrigir}`;
    for (const trecho of contem) assert.ok(texto.includes(trecho), `falta "${trecho}" em: ${texto}`);
  });
}

test('comp. 4: varios erros saem juntos e nada executa', async () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const r = await rodar(ferramenta, [`--entrada=${SEM_ARQUIVO}`, '--modo=medio', '--titulu=x', '--json']);

  assert.equal(r.codigo, 2);
  assert.equal(chamadas.length, 0);
  assert.deepEqual(codigos(r.stdout).sort(), [
    'arquivo_nao_encontrado', 'parametro_desconhecido', 'parametro_faltando', 'valor_invalido',
  ]);
});

test('comp. 2 e 3: o arquivo dado por caminho relativo chega absoluto', async () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const r = await rodar(ferramenta, [`--entrada=${path.relative(process.cwd(), ARQUIVO)}`, '--contagem=5']);

  assert.equal(r.codigo, 0, r.stdout);
  assert.equal(chamadas[0]!.entrada, path.resolve(ARQUIVO));
});

test('comp. 4: validarEntrada devolve a entrada e os erros sem executar', () => {
  const { ferramenta, chamadas } = criarFerramenta();

  const certa = validarEntrada(ferramenta, [`--entrada=${ARQUIVO}`, '--contagem=5']);
  const errada = validarEntrada(ferramenta, [`--entrada=${ARQUIVO}`]);

  assert.equal(certa.entrada.contagem, 5);
  assert.deepEqual(certa.erros, []);
  assert.deepEqual(errada.erros.map((x) => x.codigo), ['parametro_faltando']);
  assert.equal(chamadas.length, 0);
});
