// Leitura dos parâmetros das cenas de venda, sem React: o catálogo e os componentes usam.
import { txt } from '../../../_base/leitura_de_params.ts';

export type Params = Record<string, unknown>;
export type NomeDoFundo = 'creme' | 'tinta' | 'vermelho' | 'amarelo' | 'verde';

const NOMES_DE_FUNDO: readonly string[] = ['creme', 'tinta', 'vermelho', 'amarelo', 'verde'];
// Com as cores do cliente, o nome de cor não diz a cor: estes nomes dizem o papel.
const APELIDOS: Record<string, NomeDoFundo> = { principal: 'vermelho', secundaria: 'amarelo', apoio: 'verde' };
export const MAXIMO_DE_ITENS = { publicacoes: 5, mensagens: 5 };

export const lerFundo = (p: Params, padrao: NomeDoFundo = 'vermelho', chave = 'fundo'): NomeDoFundo => {
  const escrito = txt(p, chave).trim().toLowerCase();
  const nome = APELIDOS[escrito] ?? escrito;
  return NOMES_DE_FUNDO.includes(nome) ? (nome as NomeDoFundo) : padrao;
};

export const PRODUTOS = ['pizza', 'hamburguer', 'cafe', 'haltere', 'tesoura', 'casa', 'carro', 'ferramenta', 'sacola'] as const;
export type NomeDoProduto = (typeof PRODUTOS)[number];
export const PRODUTO_PADRAO: NomeDoProduto = 'sacola';

// Sem `produto`, a cena fica como antes. Valor desconhecido vira a sacola; o `validar` avisa.
export const lerProduto = (p: Params): NomeDoProduto | null => {
  const nome = txt(p, 'produto').trim().toLowerCase();
  if (!nome) return null;
  return (PRODUTOS as readonly string[]).includes(nome) ? (nome as NomeDoProduto) : PRODUTO_PADRAO;
};

// Acima do limite, ficam os primeiros.
export const lerLista = (p: Params, chave: keyof typeof MAXIMO_DE_ITENS): string[] =>
  txt(p, chave).split(';').map((item) => item.trim()).filter(Boolean).slice(0, MAXIMO_DE_ITENS[chave]);

