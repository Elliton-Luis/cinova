// T14 comp. 9 (dados): confere o assets/indice.json do repositório. Só lê.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

type Ficha = Record<string, unknown>;
type Item = { id: string; tipo: string; ficha?: Ficha };

const TEXTO = readFileSync(path.resolve(import.meta.dirname, '..', 'assets', 'indice.json'), 'utf-8');
const ITENS = (JSON.parse(TEXTO) as { itens: Item[] }).itens;
const doTipo = (tipo: string) => ITENS.filter((i) => i.tipo === tipo);

const listaDe = (valor: unknown, maximo: number): boolean =>
  Array.isArray(valor) && valor.length >= 1 && valor.length <= maximo &&
  valor.every((v) => typeof v === 'string' && v.trim() !== '');
const positivo = (valor: unknown): boolean => typeof valor === 'number' && valor > 0;
const focoValido = (valor: unknown): boolean => {
  const partes = String(valor ?? '').split(',').map((p) => (p.trim() === '' ? NaN : Number(p)));
  return partes.length === 2 && partes.every((n) => n >= 0 && n <= 1);
};

const falhas = (itens: Item[], regra: (f: Ficha) => boolean) =>
  itens.filter((i) => !regra(i.ficha ?? {})).map((i) => i.id);

test('T14 comp. 9: as 145 imagens e as 8 musicas tem ficha', () => {
  assert.ok(doTipo('imagem').length >= 145);
  assert.ok(doTipo('musica').length >= 8);
  assert.deepEqual([...doTipo('imagem'), ...doTipo('musica')].filter((i) => !i.ficha).map((i) => i.id), []);
});

test('T14 comp. 9: cada imagem tem 1 a 4 ideias, 1 a 3 climas, foco e tamanho', () => {
  assert.deepEqual(falhas(doTipo('imagem'), (f) =>
    listaDe(f.ideias, 4) && listaDe(f.clima, 3) && focoValido(f.foco) && positivo(f.largura) && positivo(f.altura),
  ), []);
});

test('T14 comp. 9: cada musica tem clima, LUFS e duracao', () => {
  assert.deepEqual(falhas(doTipo('musica'), (f) =>
    listaDe([f.clima].flat(), 3) && typeof f.lufs === 'number' && f.lufs < 0 && positivo(f.duracao_s),
  ), []);
});

test('T14 Nunca 1: o indice do repositorio nao tem arquivo do usuario nem caminho de maquina', () => {
  assert.doesNotMatch(TEXTO, /"(input[\\/]|usuario)|[A-Za-z]:\\\\|\/(home|Users)\//);
});
