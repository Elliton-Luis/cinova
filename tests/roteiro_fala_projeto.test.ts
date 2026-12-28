// T32, Entrada e comp. 7: a origem da transcrição, a cópia no projeto e o que a qualidade e o plano dizem.
import {
  anexarVoz, apagarMaterial, criar, fonte, gravar, gravarCaso, gravarMaterial, lerTexto, linhas, montarRoteiro, PASTA_DADOS_TESTE, rodar,
  semAcento,
} from './roteiro_fala_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, rmSync } from 'node:fs';
import path from 'node:path';
import { afterEach, test } from 'node:test';

afterEach(apagarMaterial);

const FALADA = 'O plano não chega ao limite.';
const SEM_NEGACAO = 'O plano chega ao limite.';
const NAO_CONFERIDO = 'Fala × roteiro: não conferido (sem transcrição)';

test('T32 entrada: sem a opcao, o validar usa material/transcricao.txt', async () => {
  const { roteiro } = gravarCaso([SEM_NEGACAO], '');
  gravarMaterial(FALADA);

  const r = await rodar(['roteiro', 'validar', roteiro]);

  assert.equal(r.status, 1, r.texto);
  assert.match(r.texto, /cena_um/);
});

test('T32 entrada: a opcao --transcricao vale mais que o material', async () => {
  const caso = gravarCaso([SEM_NEGACAO], SEM_NEGACAO);
  gravarMaterial(FALADA);

  const r = await rodar(['roteiro', 'validar', caso.roteiro, `--transcricao=${caso.transcricao}`]);

  assert.equal(r.status, 0, r.texto);
});

test('T32 comp. 7: sem transcricao o validar aceita o roteiro', async () => {
  const { roteiro } = gravarCaso([SEM_NEGACAO], '');

  const r = await rodar(['roteiro', 'validar', roteiro]);

  assert.equal(r.status, 0, r.texto);
});

test('T32 entrada: o criar guarda a copia da --transcricao em originais/', async () => {
  const texto = 'O plano chega ao limite, né?\nFim.';

  const p = await criar([SEM_NEGACAO], [`--transcricao=${fonte('copia', texto)}`]);

  assert.equal(lerTexto(p.copia), texto);
  assert.ok(lerTexto(path.join(p.pasta, 'roteiro.txt')).includes(SEM_NEGACAO));
});

test('T32 entrada: o criar guarda a copia do material padrao', async () => {
  gravarMaterial(SEM_NEGACAO);

  const p = await criar([SEM_NEGACAO]);

  assert.equal(lerTexto(p.copia), SEM_NEGACAO);
});

test('T32 comp. 7: sem transcricao o criar nao grava copia', async () => {
  const p = await criar([SEM_NEGACAO]);

  assert.equal(existsSync(p.copia), false);
});

/** Cria com o roteiro igual à fala, edita a fala no projeto, apaga o arquivo de origem e confere. */
async function conferirDepoisDeEditar(transcricao: string | null, falaEditada?: string) {
  const origem = transcricao === null ? null : fonte('editar', transcricao);
  const p = await criar([transcricao ?? SEM_NEGACAO], origem ? [`--transcricao=${origem}`] : []);
  if (origem) rmSync(origem);
  if (falaEditada) gravar(path.join(p.pasta, 'roteiro.txt'), montarRoteiro([falaEditada]));
  await anexarVoz(p.id);
  const previa = await rodar(['previa', p.id], true);
  const qualidade = await rodar(['qualidade', p.id]);
  assert.match(qualidade.texto, /Aprovável: (SIM|NÃO)/, `${previa.texto}\n${qualidade.texto}`);
  return { ...p, ...qualidade };
}

const apontamentos = (texto: string) => linhas(texto).filter((l) => l.includes('cena_um'));

test('T32 comp. 2: negacao que some deixa o video nao aprovavel', async () => {
  const q = await conferirDepoisDeEditar(FALADA, SEM_NEGACAO);

  assert.match(q.texto, /Aprovável: NÃO/);
  assert.equal(q.status, 1);
  assert.ok(apontamentos(q.texto).some((l) => l.includes('[FALHA]') && semAcento(l).includes('nao')), q.texto);
});

test('T32 comp. 3: numero diferente deixa o video nao aprovavel', async () => {
  const q = await conferirDepoisDeEditar('Foram 45 lojas fechadas.', 'Foram 46 lojas fechadas.');

  assert.match(q.texto, /Aprovável: NÃO/);
  assert.ok(apontamentos(q.texto).some((l) => l.includes('[FALHA]')), q.texto);
});

test('T32 comp. 4: trecho que falta e aviso na qualidade, e o video segue aprovavel', async () => {
  const q = await conferirDepoisDeEditar('A fila cresce muito rápido no mercado.', 'A fila cresce mercado.');

  assert.match(q.texto, /Aprovável: SIM/);
  assert.ok(apontamentos(q.texto).some((l) => l.includes('[AVISO]')), q.texto);
});

test('T32 comp. 2: roteiro igual a fala segue aprovavel e sem apontamento', async () => {
  const q = await conferirDepoisDeEditar(FALADA);

  assert.match(q.texto, /Aprovável: SIM/);
  assert.doesNotMatch(q.texto, /não conferido/);
  assert.deepEqual(apontamentos(q.texto).filter((l) => /\[(FALHA|AVISO)\]/.test(l) && /transcri|fala/i.test(l)), []);
});

test('T32 comp. 7: sem transcricao a qualidade diz que nao conferiu', async () => {
  const q = await conferirDepoisDeEditar(null);

  assert.ok(q.texto.includes(NAO_CONFERIDO), q.texto);
  assert.match(q.texto, /Aprovável: SIM/);
});

test('T32 entrada: o plano le a copia da transcricao do projeto', async () => {
  const origem = fonte('plano', FALADA);
  const p = await criar([FALADA], [`--transcricao=${origem}`]);
  rmSync(origem);
  gravar(path.join(p.pasta, 'roteiro.txt'), montarRoteiro([SEM_NEGACAO]));

  const r = await rodar(['plano', p.id]);

  assert.ok(apontamentos(r.texto).some((l) => semAcento(l).includes('nao')), r.texto);
});
