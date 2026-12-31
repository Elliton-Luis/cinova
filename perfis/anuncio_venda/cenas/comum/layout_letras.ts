// Quebra o texto em linhas que enchem a caixa: o trecho em destaque fica com a maior letra.
export type Palavra = { texto: string; destaque: boolean; riscado: boolean; quebraAntes: boolean };
export type Linha = { palavras: Palavra[]; tamanho: number; destaque: boolean };
export type Medir = (texto: string) => number; // largura com letra de 100 px

export const ALTURA_DA_LINHA = 1.1; // a folga separa a chapa da linha vizinha
const PROPORCAO_DO_TEXTO_COMUM = 0.7; // tamanho do resto em relação ao destaque
const MAXIMO_DE_QUEBRAS_LIVRES = 9; // acima disso, as combinações são demais

const marcarTrecho = (corrido: string, trecho: string): [number, number] => {
  const inicio = trecho ? corrido.indexOf(trecho) : -1;
  return inicio < 0 ? [-1, -1] : [inicio, inicio + trecho.length];
};

export function lerPalavras(texto: string, destaque = '', riscado = ''): Palavra[] {
  const blocos = texto.split(/\s+\/\s+/).map((b) => b.split(/\s+/).filter(Boolean)).filter((b) => b.length);
  const corrido = blocos.flat().join(' ');
  const [di, df] = marcarTrecho(corrido, destaque);
  const [ri, rf] = marcarTrecho(corrido, riscado);
  let posicao = 0;
  return blocos.flatMap((bloco, b) =>
    bloco.map((palavra, i) => {
      const inicio = posicao;
      const fim = inicio + palavra.length;
      posicao = fim + 1;
      return { texto: palavra, destaque: inicio < df && fim > di, riscado: inicio < rf && fim > ri, quebraAntes: i === 0 && b > 0 };
    }),
  );
}

// Quebra obrigatória: " / " do roteiro e a troca entre destaque e texto comum.
const obrigaQuebra = (palavras: Palavra[], i: number): boolean =>
  palavras[i].quebraAntes || palavras[i].destaque !== palavras[i - 1].destaque;

function montarLinhas(palavras: Palavra[], quebras: Set<number>): Palavra[][] {
  const linhas: Palavra[][] = [];
  palavras.forEach((p, i) => (i === 0 || quebras.has(i) ? linhas.push([p]) : linhas[linhas.length - 1].push(p)));
  return linhas;
}

function listarCombinacoes(palavras: Palavra[]): Palavra[][][] {
  const fixas: number[] = [];
  const livres: number[] = [];
  for (let i = 1; i < palavras.length; i++) (obrigaQuebra(palavras, i) ? fixas : livres).push(i);
  const usadas = livres.slice(0, MAXIMO_DE_QUEBRAS_LIVRES);
  return Array.from({ length: 2 ** usadas.length }, (_, mascara) =>
    montarLinhas(palavras, new Set([...fixas, ...usadas.filter((_, b) => mascara & (1 << b))])),
  );
}

function darTamanhos(linhas: Palavra[][], medir: Medir, largura: number, altura: number): Linha[] {
  const cheios = linhas.map((l) => (largura / medir(l.map((p) => p.texto).join(' '))) * 100);
  const destacados = cheios.filter((_, i) => linhas[i][0].destaque);
  const maiorDestaque = destacados.length ? Math.min(...destacados) : 0;
  const teto = maiorDestaque ? maiorDestaque * PROPORCAO_DO_TEXTO_COMUM : Math.min(...cheios) * 1.3;
  const tamanhos = linhas.map((l, i) => (l[0].destaque ? Math.min(cheios[i], maiorDestaque * 1.15) : Math.min(cheios[i], teto)));
  const total = tamanhos.reduce((soma, t) => soma + t * ALTURA_DA_LINHA, 0);
  const escala = Math.min(1, altura / total);
  return linhas.map((palavras, i) => ({ palavras, tamanho: tamanhos[i] * escala, destaque: palavras[0].destaque }));
}

// Vale a combinação com o destaque maior; depois, a com as letras maiores e menos linhas.
function darNota(linhas: Linha[]): number {
  const letras = (l: Linha) => l.palavras.reduce((s, p) => s + p.texto.length, 0);
  const media = linhas.reduce((s, l) => s + l.tamanho * letras(l), 0) / linhas.reduce((s, l) => s + letras(l), 0);
  const destaques = linhas.filter((l) => l.destaque).map((l) => l.tamanho);
  const principal = destaques.length ? Math.min(...destaques) : Math.min(...linhas.map((l) => l.tamanho));
  const pontuadas = linhas.slice(0, -1).filter((l) => /[.,?!:]$/.test(l.palavras[l.palavras.length - 1].texto)).length;
  return principal + media - linhas.length * 6 + pontuadas * 22;
}

// `larguraMinima`: a linha mais larga precisa chegar a ela, se alguma combinação chegar.
export function diagramarLetras(palavras: Palavra[], medir: Medir, largura: number, altura: number, larguraMinima = 0): Linha[] {
  if (!palavras.length) return [];
  const todas = listarCombinacoes(palavras).map((linhas) => darTamanhos(linhas, medir, largura, altura));
  const larga = (l: Linha) => (medir(l.palavras.map((p) => p.texto).join(' ')) * l.tamanho) / 100;
  const largas = todas.filter((linhas) => linhas.some((l) => larga(l) >= larguraMinima));
  return (largas.length ? largas : todas).reduce((melhor, outra) => (darNota(outra) > darNota(melhor) ? outra : melhor));
}
