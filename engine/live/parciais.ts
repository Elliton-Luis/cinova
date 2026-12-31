// A cópia entre discos usa um parcial do tamanho do vídeo. Um processo morto deixa o dele para trás.
import { existsSync, readdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { processoVive } from '../ambiente/processo_vivo.ts';
import { DIR_LIVES } from '../caminhos.ts';

const NOME_DO_PARCIAL = /^\.parcial_([0-9a-f]{12})\.(\d+)\.tmp$/;

export const nomearParcial = (id: string): string => path.join(DIR_LIVES, `.parcial_${id}.${process.pid}.tmp`);

// Sem `id`, lista os de todos os vídeos. O de um processo vivo ainda está sendo copiado.
export function listarParciaisMortos(id?: string): string[] {
  if (!existsSync(DIR_LIVES)) return [];
  return readdirSync(DIR_LIVES, { withFileTypes: true })
    .filter((item) => {
      const [, doVideo, pid] = NOME_DO_PARCIAL.exec(item.name) ?? [];
      return item.isFile() && doVideo !== undefined && (!id || doVideo === id) && !processoVive(Number(pid));
    })
    .map((item) => path.join(DIR_LIVES, item.name));
}

export function apagarParciaisMortos(id: string): void {
  for (const parcial of listarParciaisMortos(id)) rmSync(parcial, { force: true });
}
