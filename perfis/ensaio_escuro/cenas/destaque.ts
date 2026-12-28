// Que palavras de um texto fazem parte de um destaque ou de um risco.
import { normalizarPalavra } from '../../../engine/roteiro/tempo_dos_elementos.ts';

// A sequência exata ou, sem ela, cada palavra igual.
export function marcarDestaque(termos: string[], destaque: string): boolean[] {
  const doTexto = termos.map(normalizarPalavra);
  const procuradas = destaque.split(/\s+/).map(normalizarPalavra).filter(Boolean);
  const marcas = termos.map(() => false);
  if (!procuradas.length) return marcas;
  const inicio = doTexto.findIndex((_, i) => procuradas.every((p, k) => doTexto[i + k] === p));
  if (inicio >= 0) return marcas.map((_, i) => i >= inicio && i < inicio + procuradas.length);
  return doTexto.map((p) => procuradas.includes(p));
}

export const temPalavrasDoDestaque = (texto: string, destaque: string): boolean =>
  marcarDestaque(texto.split(/\s+/).filter(Boolean), destaque).some(Boolean);
