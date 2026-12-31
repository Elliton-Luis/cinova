// Fichas das cenas do lançamento. Entram no catálogo geral em `perfis/catalogo_cenas.ts`.
import type { EspecificacaoCatalogoCena } from '../catalogo_cenas.ts';
import { sonsDaAcao, sonsDaTela, sonsDoFinal, sonsDoGancho, sonsDoResultado } from './cenas/comum/tempos.ts';

const EM_COMUM = [
  '_base/fontes.ts',
  '_base/tela.ts',
  '_base/cor.ts',
  '_base/fonte_pronta.ts',
  '_base/quebra.ts',
  ...[
    'comum/palco.tsx', 'comum/parametros.ts', 'comum/quadro.ts', 'comum/ritmo.ts', 'comum/tempos.ts', 'comum/texto.tsx',
    'interface/aparelho.tsx', 'interface/aviso.tsx', 'interface/cartao.tsx', 'interface/cursor.tsx', 'interface/faixa.tsx',
    'interface/formulario.tsx', 'interface/icones.tsx', 'interface/medidas_da_lista.ts', 'interface/navegacao.tsx',
    'interface/selo_do_produto.tsx', 'interface/teclado.tsx', 'interface/tela_do_app.tsx',
  ].map((a) => `lancamento/cenas/${a}`),
];

const ficha = (tipo: string) => ({ tipo, arquivo_fonte: `lancamento/cenas/${tipo}.tsx`, arquivos_comuns: EM_COMUM });

// A tela do produto é uma só: a faixa do topo e o botão valem para as duas cenas.
const DA_TELA = ['topo', 'botao_da_tela'];
const PADROES_DA_TELA = { topo: 'semana', botao_da_tela: 'Adicionar' };
const TOPO = 'topo=: semana (padrão), nenhum ou "Aba;Aba" (2 a 4)';
const BOTAO_DA_TELA = 'botao_da_tela="Adicionar"';
const ITENS = 'itens="09:00 Ana|Corte;...": de 2 a 5, cada um texto|detalhe';
const EXEMPLO_DE_ITENS = '09:00 Ana|Corte;10:30 Bruno|Barba;14:00 Carla|Escova';

export const CENAS_DO_LANCAMENTO: Record<string, EspecificacaoCatalogoCena> = {
  lanca_gancho: {
    ...ficha('lanca_gancho'),
    parametros_obrigatorios: ['texto'],
    limites_de_caracteres: { texto: 40 },
    instantes_das_acoes: sonsDoGancho,
    exemplo: {
      descricao: 'Poucas palavras enormes e os avisos do produto atravessando a tela.',
      segundos: 3.7,
      params: { texto: 'Agenda cheia. / Cabeça leve.', destaque: 'Cabeça leve.' },
    },
    parametros: ['texto="Frase / Frase": obrigatório, poucas palavras, até 40 caracteres', 'destaque="trecho": em cor', 'itens="hora aviso|detalhe;...": os cartões que passam'],
  },
  lanca_tela: {
    ...ficha('lanca_tela'),
    parametros_do_video: DA_TELA,
    padroes_do_video: PADROES_DA_TELA,
    parametros_obrigatorios: ['produto', 'titulo'],
    minimo_de_itens: { itens: 2 },
    limites_de_caracteres: { titulo: 40 },
    instantes_das_acoes: sonsDaTela,
    exemplo: {
      descricao: 'A tela do produto se monta em camadas, com a lista do cliente.',
      segundos: 5.5,
      params: { produto: 'Agenda do Dia', titulo: 'Tudo num lugar só.', itens: EXEMPLO_DE_ITENS },
    },
    parametros: ['produto="Nome": obrigatório', 'titulo="Frase": obrigatório', ITENS, TOPO, BOTAO_DA_TELA],
  },
  lanca_acao: {
    ...ficha('lanca_acao'),
    parametros_obrigatorios: ['titulo', 'campo', 'digitado'],
    limites_de_caracteres: { titulo: 40 },
    instantes_das_acoes: sonsDaAcao,
    exemplo: {
      descricao: 'Close no formulário: o cursor digita e aperta o botão.',
      segundos: 6,
      params: { titulo: 'Marque em segundos.', campo: 'Nome do cliente', digitado: 'Diego', botao: 'Confirmar' },
    },
    parametros: ['titulo="Frase": obrigatório', 'campo="Rótulo": obrigatório', 'digitado="Texto": obrigatório, até 24', 'botao="Confirmar"', 'titulo_do_formulario="Novo"'],
  },
  lanca_resultado: {
    ...ficha('lanca_resultado'),
    parametros_do_video: DA_TELA,
    padroes_do_video: PADROES_DA_TELA,
    parametros_obrigatorios: ['titulo'],
    minimo_de_itens: { itens: 2 },
    limites_de_caracteres: { titulo: 40 },
    instantes_das_acoes: sonsDoResultado,
    exemplo: {
      descricao: 'O item novo encaixa na lista e o aviso chega.',
      segundos: 5,
      params: { titulo: 'O cliente recebe o aviso.', produto: 'Agenda do Dia', itens: EXEMPLO_DE_ITENS, novo: '16:00 Diego|Corte', aviso_na_tela: 'Horário confirmado' },
    },
    parametros: ['titulo="Frase": obrigatório', ITENS, 'novo="16:00 Diego|Corte": o item que entra', 'aviso_na_tela="Frase"', 'produto="Nome": no cabeçalho', TOPO, BOTAO_DA_TELA],
  },
  lanca_final: {
    ...ficha('lanca_final'),
    parametros_obrigatorios: ['marca', 'chamada'],
    instantes_das_acoes: sonsDoFinal,
    exemplo: {
      descricao: 'Cena final: selo, marca, botão com a chamada e aviso.',
      segundos: 4.6,
      params: { marca: 'Agenda do Dia', chamada: 'Comece hoje', apoio: 'O seu dia, em ordem.', aviso: 'Produto fictício. Vídeo de demonstração.' },
    },
    parametros: ['marca="Nome": obrigatório', 'chamada="Texto do botão": obrigatório', 'apoio="Frase curta"', 'aviso="Texto pequeno"'],
  },
};
