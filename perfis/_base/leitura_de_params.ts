// Leitura dos parâmetros de uma cena, sem React: o Node também usa.
export const txt = (p: Record<string, unknown>, k: string, padrao = ''): string =>
  typeof p[k] === 'string' ? (p[k] as string) : p[k] !== undefined ? String(p[k]) : padrao;

// Cena com obra: o selo pode ficar sobre ela. Sem obra, o texto ocupa a tela.
// A imagem achada por `busca_imagem` já chega em `imagem`; busca sem resultado não é obra.
export const temObra = (p: Record<string, unknown>): boolean => Boolean(p.imagem || p.esq_imagem);
