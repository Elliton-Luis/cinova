// A marca de um envio. Enquanto ela existe, o mesmo áudio não é enviado de novo.
import { readFileSync, rmSync, writeFileSync } from 'node:fs';
import { repetirSeOcupado, trocarPorRenomeacao } from '../midia/trava_de_arquivo.ts';

export type Trabalho =
  | { estado: 'enviando' | 'incerto'; pid: number }
  | { estado: 'enviado'; pid: number; trabalho: string };

const codigoDe = (erro: unknown): string | undefined => (erro as NodeJS.ErrnoException).code;

export function reservarTrabalho(arquivo: string): boolean {
  try {
    writeFileSync(arquivo, JSON.stringify({ estado: 'enviando', pid: process.pid }), { flag: 'wx' });
    return true;
  } catch (erro) {
    if (codigoDe(erro) === 'EEXIST') return false;
    throw erro;
  }
}

export function lerTrabalho(arquivo: string): Trabalho | undefined {
  try {
    const marca = JSON.parse(readFileSync(arquivo, 'utf-8')) as Trabalho | null;
    if (marca?.estado === 'enviado' ? typeof marca.trabalho === 'string' : Number.isInteger(marca?.pid)) return marca!;
  } catch (erro) {
    if (codigoDe(erro) === 'ENOENT') return undefined;
    if (!(erro instanceof SyntaxError)) throw erro;
  }
  // Marca ilegível: na dúvida, o envio é incerto.
  return { estado: 'incerto', pid: 0 };
}

export function anotarTrabalho(arquivo: string, marca: Trabalho): void {
  trocarPorRenomeacao(arquivo, JSON.stringify(marca));
}

export function apagarTrabalho(arquivo: string): void {
  repetirSeOcupado(() => rmSync(arquivo, { force: true }));
}
