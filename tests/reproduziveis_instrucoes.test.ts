// T46 comp. 9: o guia diz como fazer o vídeo de um cliente. Só lê o documento.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { REPOSITORIO } from './anuncio_de_teste.ts';

test('T46 comp. 9: o guia cita novo-perfil, a pasta perfis/, a folha rapida e o roteiro de projeto ja criado', () => {
  const guia = readFileSync(path.join(REPOSITORIO, 'docs', 'guia_agente.md'), 'utf-8');

  for (const trecho of [/novo-perfil/, /perfis\//, /--folha/, /projetos\/[^\n]*roteiro\.txt/]) assert.match(guia, trecho);
});
