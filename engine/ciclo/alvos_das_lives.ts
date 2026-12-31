import { lstatSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { DIR_LIVES } from '../caminhos.ts';
import { listarParciaisMortos } from '../live/parciais.ts';

// Só o que se refaz de graça: o som e a cópia que parou no meio. Valem os nomes exatos e os parciais `.PID.tmp`.
const SOM_GRAVADO = /^som(_\d+_\d+)?\.ogg(\.\d+\.tmp)?$/;

// `withFileTypes` não segue atalho nem junção: eles não são pasta nem arquivo.
function listarSonsDaLive(live: string): string[] {
  const pasta = path.join(live, 'som');
  if (!lstatSync(pasta, { throwIfNoEntry: false })?.isDirectory()) return [];
  return readdirSync(pasta, { withFileTypes: true })
    .filter((item) => item.isFile() && SOM_GRAVADO.test(item.name))
    .map((item) => path.join(pasta, item.name));
}

export function listarAlvosDasLives(): string[] {
  if (!lstatSync(DIR_LIVES, { throwIfNoEntry: false })) return [];
  const sons = readdirSync(DIR_LIVES, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .flatMap((item) => listarSonsDaLive(path.join(DIR_LIVES, item.name)));
  return [...sons, ...listarParciaisMortos()];
}
