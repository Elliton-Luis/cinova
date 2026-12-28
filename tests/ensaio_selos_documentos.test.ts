// T26 "Documentar": as regras do ensaio, o guia do agente e a ajuda do `referencia`.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const RAIZ = path.join(import.meta.dirname, '..');
const ler = (arquivo: string) => readFileSync(path.join(RAIZ, arquivo), 'utf-8');

test('T26 Documentar: o REGRAS do ensaio ensina o @ selo e diz quantos prints usar', () => {
  const regras = ler('perfis/ensaio_escuro/REGRAS.md');

  assert.match(regras, /@ selo imagem=/);
  assert.match(regras, /@ selo logo=/);
  assert.match(regras, /3 a 5/);
});

test('T26 Documentar: o guia do agente manda perguntar pelos prints', () => {
  assert.match(ler('docs/guia_agente.md'), /pergunt\w*[^\n]*print/i);
});

test('T26 Documentar: a ajuda do referencia mostra os selos e como pedir um', () => {
  const cli = (...args: string[]) => {
    const r = spawnSync(process.execPath, ['cabine/cli.ts', ...args], {
      cwd: RAIZ, encoding: 'utf-8', env: { ...process.env, HS_RAIZ_DADOS: PASTA_DADOS_TESTE },
    });
    assert.equal(r.status, 0, r.stderr);
    return r.stdout;
  };

  assert.match(cli('ajuda'), /referencia \[[^\]]*selos/);
  assert.match(cli('referencia', 'selos'), /@ selo/);
});
