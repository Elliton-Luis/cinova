import { parsearParams } from '../roteiro/parser.ts';
import type { OpcaoDeThumb } from './tipos.ts';

const CABECALHO = /^==\s*(\d+)\s+([^\s|]+)\s*(?:\|(.*))?$/;

export function lerThumbs(bruto: string): OpcaoDeThumb[] {
  const opcoes: OpcaoDeThumb[] = [];
  // O trim também tira a marca BOM de um arquivo salvo no Windows.
  bruto.split(/\r\n?|\n/).forEach((linha, indice) => {
    const l = linha.trim();
    if (!l || l.startsWith('#')) return;
    const partes = l.match(CABECALHO);
    if (!partes) {
      throw new Error(`thumbs.txt linha ${indice + 1}: use '== <número> <estilo> | imagem="..." texto="..."'.\n  ${l}`);
    }
    const [, numero, estilo, params = ''] = partes;
    try {
      opcoes.push({ numero: Number(numero), estilo, params: parsearParams(params) });
    } catch {
      throw new Error(`thumbs.txt linha ${indice + 1}: opção ${numero}: valor inválido.\n  ${l}`);
    }
  });
  return opcoes;
}
