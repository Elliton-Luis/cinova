// Quebra uma frase em linhas equilibradas e acha a maior letra que cabe. " / " força a quebra.
export type Limites = {
  largura: number;
  altura: number;
  maximo: number;
  minimo: number;
  linhas: number;
  medir: (texto: string) => number; // largura com letra de 100 px
};

export const ALTURA_DA_LINHA = 1.12;
const GANHO_PARA_MAIS_UMA_LINHA = 1.12;

// Em quantas linhas dá para partir, com a mais larga o mais curta possível.
function equilibrar(palavras: string[], linhas: number, medir: Limites['medir']): string[] {
  if (linhas <= 1 || palavras.length <= 1) return [palavras.join(' ')];
  let melhor: string[] = [palavras.join(' ')];
  let larguraDaMelhor = medir(melhor[0]);
  for (let i = 1; i < palavras.length; i++) {
    const tentativa = [palavras.slice(0, i).join(' '), ...equilibrar(palavras.slice(i), linhas - 1, medir)];
    const larga = Math.max(...tentativa.map(medir));
    if (larga < larguraDaMelhor) [melhor, larguraDaMelhor] = [tentativa, larga];
  }
  return melhor;
}

export function quebrarFrase(texto: string, { largura, altura, maximo, minimo, linhas, medir }: Limites) {
  const blocos = texto.split(/\s+\/\s+/).map((b) => b.split(/\s+/).filter(Boolean)).filter((b) => b.length);
  const maior = Math.max(linhas, blocos.length);
  let escolha = { linhas: [] as string[], tamanho: 0 };
  for (let n = blocos.length || 1; n <= maior; n++) {
    const partes = blocos.length > 1 ? blocos.map((b) => b.join(' ')) : equilibrar(blocos[0] ?? [], n, medir);
    const larga = Math.max(1, ...partes.map(medir));
    const tamanho = Math.min(maximo, (largura / larga) * 100, altura / (partes.length * ALTURA_DA_LINHA));
    // Mais uma linha só vale se a letra crescer de verdade.
    if (tamanho > escolha.tamanho * GANHO_PARA_MAIS_UMA_LINHA) escolha = { linhas: partes, tamanho };
  }
  return { linhas: escolha.linhas, tamanho: Math.max(minimo, Math.floor(escolha.tamanho)) };
}
