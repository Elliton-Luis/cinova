// Leitura dos parâmetros de uma cena, sem React: o Node também usa.
export const txt = (p: Record<string, unknown>, k: string, padrao = ''): string =>
  typeof p[k] === 'string' ? (p[k] as string) : p[k] !== undefined ? String(p[k]) : padrao;
