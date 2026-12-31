// T46: os roteiros escritos dentro do REGRAS.md de um perfil.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { Modelo } from './modelo_de_teste.ts';
import { pastaDoPerfil } from './modelo_roteiro_de_teste.ts';

export const lerRegras = (modelo: Modelo): string =>
  readFileSync(path.join(pastaDoPerfil(modelo), 'REGRAS.md'), 'utf-8').replace(/\r\n/g, '\n');

/** Os blocos de código que são roteiro inteiro: têm cabeçalho "perfil:" e cenas. */
export const roteirosDasRegras = (modelo: Modelo): string[] =>
  [...lerRegras(modelo).matchAll(/```[a-z]*\n([\s\S]*?)```/g)]
    .map((m) => m[1])
    .filter((bloco) => /^perfil:/m.test(bloco) && /^==/m.test(bloco));
