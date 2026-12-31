// T54 comp. 9 e 11: catalogo, lista, nomes repetidos e os comandos antigos.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { listarFerramentas, montarCatalogo } from '../cabine/ferramentas/catalogo.ts';
import { coletar, criarFerramenta, lerJson, PARAMETROS } from './ferramentas_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const cli = (...args: string[]) =>
  spawnSync(process.execPath, ['cabine/cli.ts', ...args], {
    cwd: REPOSITORIO, env: process.env, encoding: 'utf-8', timeout: 60_000,
  });
const com = (nome: string) => criarFerramenta(undefined, nome).ferramenta;
const DUAS = () => montarCatalogo([com('medir_mentira'), com('reduzir_mentira')], ['listar', 'perfis']);

function listar(args: string[], catalogo = DUAS()) {
  const c = coletar();
  const codigo = listarFerramentas(catalogo, args, c.saidas);
  return { codigo, stdout: c.stdout(), stderr: c.stderr() };
}

/** O que a lista traz de cada ferramenta: tudo, menos `executar`. */
const fichaDe = (nome: string) => ({
  nome,
  descricao: `Ferramenta de mentira ${nome}`,
  parametros: PARAMETROS,
  exemplo: `npm run cli -- ${nome} --entrada=a.wav --contagem=5`,
  gasta: false,
});

test('comp. 11: nomes diferentes carregam, e achar devolve o objeto pelo nome', () => {
  const ferramenta = com('medir_mentira');

  const catalogo = montarCatalogo([ferramenta, com('reduzir_mentira')], ['listar', 'perfis']);

  assert.equal(catalogo.achar('medir_mentira'), ferramenta);
  assert.equal(catalogo.achar('nao_existe'), undefined);
  assert.equal(catalogo.ferramentas.length, 2);
});

test('comp. 11: dois nomes iguais falham ao carregar', () => {
  assert.throws(() => montarCatalogo([com('medir_mentira'), com('medir_mentira')], ['listar']), Error);
});

test('comp. 11: nome igual a um comando antigo falha ao carregar', () => {
  assert.throws(() => montarCatalogo([com('perfis')], ['listar', 'perfis']), Error);
});

test('comp. 9: ferramentas --json traz tudo de cada uma, menos executar', () => {
  const r = listar(['--json']);

  assert.equal(r.codigo, 0, r.stderr);
  const saida = lerJson(r.stdout);
  assert.equal(saida.ok, true);
  assert.equal(saida.ferramenta, 'ferramentas');
  assert.deepEqual(saida.resultado, { ferramentas: [fichaDe('medir_mentira'), fichaDe('reduzir_mentira')] });
});

test('comp. 9 e 6: sem --json lista o nome e a descricao de cada uma', () => {
  const r = listar([]);

  assert.equal(r.codigo, 0, r.stderr);
  for (const trecho of ['medir_mentira', 'reduzir_mentira', 'Ferramenta de mentira medir_mentira', 'Ferramenta de mentira reduzir_mentira']) {
    assert.ok(r.stdout.includes(trecho), `falta "${trecho}" em: ${r.stdout}`);
  }
});

test('comp. 9: --nome mostra so aquela', () => {
  const r = listar(['--nome=reduzir_mentira', '--json']);

  assert.equal(r.codigo, 0, r.stderr);
  assert.deepEqual(lerJson(r.stdout).resultado, { ferramentas: [fichaDe('reduzir_mentira')] });
});

test('comp. 9: --nome que nao existe da valor_invalido e saida 2', () => {
  const r = listar(['--nome=nao_existe', '--json']);

  assert.equal(r.codigo, 2);
  const saida = lerJson(r.stdout);
  assert.equal(saida.ok, false);
  assert.equal(saida.ferramenta, 'ferramentas');
  assert.deepEqual(saida.erros.map((e: { codigo: string }) => e.codigo), ['valor_invalido']);
});

test('comp. 10: a lista acima de 4.000 caracteres sai inteira', () => {
  const nomes = Array.from({ length: 12 }, (_, i) => `mentira_${i}`);
  const catalogo = montarCatalogo(nomes.map(com), []);

  const r = listar(['--json'], catalogo);

  assert.equal(r.codigo, 0);
  assert.ok(r.stdout.length > 4000);
  assert.equal(lerJson(r.stdout).resultado.ferramentas.length, 12);
});

test('comp. 9 e 5: cli -- ferramentas --json sai 0 com uma linha so', () => {
  const r = cli('ferramentas', '--json');

  assert.equal(r.status, 0, r.stderr);
  const saida = lerJson(r.stdout);
  assert.equal(saida.ok, true);
  assert.equal(saida.ferramenta, 'ferramentas');
  assert.ok(Array.isArray(saida.resultado.ferramentas));
});

test('comp. 9 e 7: cli -- ferramentas --nome de quem nao existe sai 2', () => {
  const r = cli('ferramentas', '--nome=nao_existe', '--json');

  assert.equal(r.status, 2, r.stdout + r.stderr);
  assert.equal(lerJson(r.stdout).ok, false);
});

test('comandos antigos: perfis lista no mesmo formato', () => {
  const r = cli('perfis');

  assert.equal(r.status, 0, r.stderr);
  assert.match(r.stdout, /^colagem_editorial\s+\| (9:16|16:9) \| .+ — cenas: .+$/m);
});

test('comandos antigos: parametro por posicao continua a valer', () => {
  const r = cli('referencia', 'selos');

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.startsWith('@ selo imagem="originais/selos/<arquivo>" | logo=<nome>'), r.stdout);
});

test('comandos antigos: erro de uso continua texto no stderr e saida 1', () => {
  const r = cli('anexar-audio');

  assert.equal(r.status, 1, r.stdout);
  assert.equal(r.stderr.trim(), 'Uso: npm run cli -- anexar-audio <id_projeto> [<caminho_audio>]');
});

test('comandos antigos: comando desconhecido continua a mostrar a ajuda com saida 0', () => {
  const r = cli('nao_existe');

  assert.equal(r.status, 0, r.stderr);
  assert.ok(r.stdout.startsWith('Estúdio de Histórias 2D ('), r.stdout);
  assert.ok(r.stdout.includes('npm run limpar -- [--escopos=...] [--simular]'), r.stdout);
});

test('comp. 11: COMANDOS_ANTIGOS tem todos os comandos que o cli.ts atende, e so eles', () => {
  const ler = (arquivo: string) => readFileSync(path.join(REPOSITORIO, arquivo), 'utf-8');
  const atendidos = [...ler('cabine/cli.ts').matchAll(/\bcmd === '([^']+)'/g)].map((m) => m[1]!);
  const lista = ler('cabine/ferramentas/terminal.ts').match(/COMANDOS_ANTIGOS = \[([^\]]*)\]/)?.[1] ?? '';
  const declarados = [...lista.matchAll(/'([^']+)'/g)].map((m) => m[1]!);

  assert.ok(atendidos.includes('roteiro') && atendidos.includes('listar'), atendidos.join(', '));
  // `ajuda` e o comando sem nome: o cli.ts nao o compara.
  assert.deepEqual([...declarados].sort(), [...new Set([...atendidos, 'ajuda'])].sort());
});
