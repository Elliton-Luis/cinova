// Fichas das cenas do anúncio de venda. Entram no catálogo geral em `perfis/catalogo_cenas.ts`.
import type { EspecificacaoCatalogoCena } from '../catalogo_cenas.ts';
import { PRODUTO_PADRAO, PRODUTOS } from './cenas/comum/parametros.ts';
import { temposDaConversa, temposDaOferta, temposDoFeed, temposDoGancho } from './cenas/comum/tempos.ts';

const EM_COMUM = [
  '_base/fontes.ts',
  '_base/cor.ts',
  ...['comum/cartaz.tsx', 'comum/titular.tsx', 'comum/layout_letras.ts', 'comum/paleta.ts', 'comum/cores_do_tema.ts', 'comum/parametros.ts', 'comum/quadro.ts', 'comum/tempos.ts', 'desenhos/traco.tsx', 'desenhos/peca.ts'].map((a) => `anuncio_venda/cenas/${a}`),
];

// Os desenhos de produto ficam em um arquivo por grupo.
const GRUPOS_DO_PRODUTO = ['produto', 'comida', 'servicos', 'bens'];
const desenhos = (...nomes: string[]): string[] => [
  ...EM_COMUM,
  ...nomes.flatMap((n) => (n === 'produto' ? GRUPOS_DO_PRODUTO : [n])).map((n) => `anuncio_venda/cenas/desenhos/${n}.tsx`),
];

const FUNDO = 'fundo=: creme, tinta, principal, secundaria ou apoio (vermelho, amarelo e verde valem)';
const PRODUTO = `produto=: ${PRODUTOS.join(', ')}`;
const REPETE = 'produto';
const VALORES_DO_PRODUTO = { produto: { aceitos: PRODUTOS, padrao: PRODUTO_PADRAO } };
const antesDaCobertura = (_p: unknown, _palavras: unknown, { duracao }: { duracao: number }): number => duracao - 9;
const COBRE = 'cobre="": cor que cobre a tela no fim, para o corte';

export const CENAS_DO_ANUNCIO: Record<string, EspecificacaoCatalogoCena> = {
  venda_gancho: {
    tipo: 'venda_gancho',
    arquivo_fonte: 'anuncio_venda/cenas/venda_gancho.tsx',
    arquivos_comuns: desenhos('figura', 'olho', 'pedestre', 'produto'),
    valores_com_padrao: VALORES_DO_PRODUTO,
    parametro_que_se_repete: REPETE,
    parametros_obrigatorios: ['texto'],
    instantes_das_acoes: temposDoGancho,
    quadro_completo: antesDaCobertura,
    exemplo: {
      descricao: 'A dor em letras enormes, com um desenho que se mexe.',
      segundos: 2.8,
      params: { texto: 'Seu cliente / passou direto.', destaque: 'passou direto.', figura: 'pedestre' },
    },
    parametros: [
      'texto="Frase": obrigatório; " / " quebra a linha',
      'destaque="trecho": em cor, com a maior letra',
      'riscado="trecho": recebe um risco grosso depois da entrada',
      FUNDO,
      'figura=: pedestre ou olho',
      PRODUTO,
      COBRE,
    ],
  },
  venda_feed: {
    tipo: 'venda_feed',
    arquivo_fonte: 'anuncio_venda/cenas/venda_feed.tsx',
    arquivos_comuns: desenhos('celular', 'publicacao', 'destaque_do_feed', 'mao', 'produto'),
    valores_com_padrao: VALORES_DO_PRODUTO,
    parametro_que_se_repete: REPETE,
    parametros_obrigatorios: ['texto'],
    instantes_das_acoes: temposDoFeed,
    quadro_completo: antesDaCobertura,
    exemplo: {
      descricao: 'Um celular em que as publicações passam até uma fazer o dedo parar.',
      segundos: 4.2,
      params: { texto: 'Mais um post igual.', publicacoes: 'Promoção!;Bom dia!;Confira', parada: 'Peraí. O que é isso?' },
    },
    parametros: [
      'texto="Título": obrigatório',
      'publicacoes="a;b": até 5 publicações ignoradas',
      'parada="Frase": a publicação que faz o dedo parar',
      PRODUTO,
      'destaque="trecho": em cor, com a maior letra',
      FUNDO,
      COBRE,
    ],
  },
  venda_conversa: {
    tipo: 'venda_conversa',
    arquivo_fonte: 'anuncio_venda/cenas/venda_conversa.tsx',
    arquivos_comuns: desenhos('celular', 'mensagem', 'sino'),
    parametros_obrigatorios: ['mensagens'],
    instantes_das_acoes: temposDaConversa,
    quadro_completo: antesDaCobertura,
    exemplo: {
      descricao: 'Mensagens de clientes que chegam uma a uma, com contador.',
      segundos: 4.6,
      params: { mensagens: 'Oi, vi o vídeo de vocês;Quanto custa?;Quero um orçamento', texto: 'É aqui que a venda começa.' },
    },
    parametros: ['mensagens="a;b": de 2 a 5, obrigatório', 'texto="Título"', 'destaque="trecho"', FUNDO, COBRE],
  },
  venda_oferta: {
    tipo: 'venda_oferta',
    arquivo_fonte: 'anuncio_venda/cenas/venda_oferta.tsx',
    arquivos_comuns: desenhos('assinatura', 'botao', 'mao', 'produto'),
    valores_com_padrao: VALORES_DO_PRODUTO,
    parametro_que_se_repete: REPETE,
    parametros_obrigatorios: ['marca', 'chamada'],
    instantes_das_acoes: temposDaOferta,
    quadro_completo: antesDaCobertura,
    exemplo: {
      descricao: 'Cena final: marca grande, chamada como botão que recebe um toque.',
      segundos: 4.4,
      params: { marca: 'Cinova', chamada: 'Peça o seu vídeo', apoio: 'Anúncios que fazem o cliente parar.' },
    },
    parametros: [
      'marca="Nome": obrigatório',
      'chamada="Texto do botão": obrigatório',
      'apoio="Frase curta"',
      'contato="Como falar"',
      'aviso="Texto pequeno"',
      PRODUTO,
      FUNDO,
    ],
  },
};
