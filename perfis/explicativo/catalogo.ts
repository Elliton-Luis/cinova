// Fichas das cenas do vídeo explicativo. Entram no catálogo geral em `perfis/catalogo_cenas.ts`.
import type { EspecificacaoCatalogoCena } from '../catalogo_cenas.ts';
import { sonsDaAcao, sonsDaEtapa, sonsDaPergunta, sonsDoDado, sonsDoMapa } from './cenas/comum/tempos.ts';

const EM_COMUM = [
  '_base/fontes.ts',
  '_base/tela.ts',
  '_base/cor.ts',
  '_base/fonte_pronta.ts',
  '_base/frase.tsx',
  '_base/quebra.ts',
  ...[
    'comum/botao.tsx', 'comum/cabecalho.tsx', 'comum/caminho.tsx', 'comum/chegada.tsx', 'comum/cores.ts', 'comum/estacao.tsx',
    'comum/mundo.ts', 'comum/objeto.tsx', 'comum/palco.tsx', 'comum/parametros.ts', 'comum/ritmo.ts', 'comum/rotulos.tsx',
    'comum/tempos.ts', 'comum/texto.tsx', 'desenhos/indice.tsx', 'desenhos/traco.tsx', 'desenhos/pessoa.tsx', 'desenhos/celular.tsx',
    'desenhos/documento.tsx', 'desenhos/loja.tsx', 'desenhos/predio.tsx', 'desenhos/caminhao.tsx', 'desenhos/dinheiro.tsx',
    'desenhos/calendario.tsx', 'desenhos/ferramenta.tsx', 'desenhos/caixa.tsx', 'desenhos/consulta.tsx',
    'desenhos/mensagem.tsx', 'desenhos/escudo.tsx', 'desenhos/grafico.tsx', 'desenhos/assunto_do_celular.tsx',
  ].map((a) => `explicativo/cenas/${a}`),
];

const DESENHO = 'pessoa, celular, documento, loja, predio, caminhao, dinheiro, calendario, ferramenta, caixa, consulta, mensagem, escudo ou grafico';
const ASSUNTO = 'tema_do_desenho=: entrega (padrão), saude, servico ou documento. Repita em todas as cenas';
const DESENHOS = `desenhos="a;b;c": obrigatório, de 3 a 5: ${DESENHO}`;

const DO_VIDEO = ['tema_do_desenho']; // o mesmo valor em todas as cenas
const ficha = (tipo: string) => ({ tipo, arquivo_fonte: `explicativo/cenas/${tipo}.tsx`, arquivos_comuns: EM_COMUM });

export const CENAS_DO_EXPLICATIVO: Record<string, EspecificacaoCatalogoCena> = {
  explica_pergunta: {
    ...ficha('explica_pergunta'),
    parametros_do_video: DO_VIDEO,
    parametros_obrigatorios: ['texto'],
    instantes_das_acoes: sonsDaPergunta,
    exemplo: {
      descricao: 'A dúvida do público em letras enormes, com o desenho.',
      segundos: 3.8,
      params: { texto: 'Seu cliente pediu. / E agora?', destaque: 'E agora?', desenho: 'celular' },
    },
    parametros: ['texto="Pergunta": obrigatório; " / " separa as frases', 'destaque="trecho": em cor', `desenho=: ${DESENHO}`, ASSUNTO],
  },
  explica_mapa: {
    ...ficha('explica_mapa'),
    parametros_do_video: DO_VIDEO,
    parametros_obrigatorios: ['desenhos'],
    minimo_de_itens: { desenhos: 3 },
    limites_de_caracteres: { titulo: 40 },
    instantes_das_acoes: sonsDoMapa,
    quadro_completo: (params, _palavras, { duracao }) => (params.estado === 'aceso' ? duracao - 1 : Math.round(duracao * 0.5)),
    exemplo: {
      descricao: 'O caminho inteiro, apagado no começo ou aceso no fim.',
      segundos: 5,
      params: { desenhos: 'celular;documento;caixa;caminhao', titulo: 'Do pedido à entrega' },
    },
    parametros: [DESENHOS, 'titulo="Título"', 'estado=: apagado (padrão) ou aceso', 'rotulos="a;b;c": um nome sob cada estação', ASSUNTO],
  },
  explica_etapa: {
    ...ficha('explica_etapa'),
    parametros_do_video: DO_VIDEO,
    parametros_obrigatorios: ['desenhos', 'numero', 'titulo'],
    minimo_de_itens: { desenhos: 3 },
    limites_de_caracteres: { titulo: 40, texto: 60 },
    instantes_das_acoes: sonsDaEtapa,
    exemplo: {
      descricao: 'A câmera chega à estação, que acende.',
      segundos: 5.2,
      params: { desenhos: 'celular;documento;caixa;caminhao', numero: 2, titulo: 'A equipe confere', texto: 'Nada segue com dado errado.' },
    },
    parametros: [DESENHOS, 'numero=2: obrigatório, de 1 ao total', 'titulo="Título": obrigatório', 'texto="Apoio"', ASSUNTO],
  },
  explica_dado: {
    ...ficha('explica_dado'),
    parametros_obrigatorios: ['valor', 'rotulo'],
    instantes_das_acoes: sonsDoDado,
    exemplo: {
      descricao: 'Um número enorme com a origem.',
      segundos: 4,
      params: { valor: '3 passos', rotulo: 'Para fazer o pedido', fonte: 'Fonte: guia do serviço' },
    },
    parametros: ['valor="Número": obrigatório', 'rotulo="O que ele mede": obrigatório', 'fonte="Origem"'],
  },
  explica_acao: {
    ...ficha('explica_acao'),
    parametros_do_video: DO_VIDEO,
    parametros_obrigatorios: ['marca', 'acao'],
    instantes_das_acoes: sonsDaAcao,
    exemplo: {
      descricao: 'Cena final: marca, botão com o próximo passo e aviso.',
      segundos: 5,
      params: { marca: 'Empresa Exemplo', acao: 'Faça o seu pedido', aviso: 'Empresa fictícia. Vídeo de demonstração.' },
    },
    parametros: ['marca="Nome": obrigatório', 'acao="Próximo passo": obrigatório', 'contato="Como falar"', 'aviso="Texto pequeno"', ASSUNTO],
  },
};
