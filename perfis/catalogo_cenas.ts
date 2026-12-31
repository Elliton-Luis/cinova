import type { LugarDoSelo, TipoTransicao, RegraFoleyCena } from '../engine/contratos.ts';
import { CENAS_DO_ENSAIO_VIVO } from './ensaio_vivo/catalogo.ts';
import { CENAS_DO_ANUNCIO } from './anuncio_venda/catalogo.ts';
import { CENAS_DO_EXPLICATIVO } from './explicativo/catalogo.ts';
import { CENAS_DA_OBRA } from './obra_em_etapas/catalogo.ts';
import { CENAS_DO_LANCAMENTO } from './lancamento/catalogo.ts';
import { temObra } from './_base/leitura_de_params.ts';
import type { ExemploCena } from './_base/params.ts';
import {
  instantesDaComparacao,
  instantesDaDefinicao,
  instantesDaEntrada,
  instantesDaFrase,
  instantesDaImagem,
  instantesDaImagemTexto,
  instantesDoDueto,
  type InstantesDosElementos,
} from './ensaio_escuro/instantes_dos_elementos.ts';
import {
  quadroDaFrase,
  quadroDaComparacao,
  quadroDaImagemTexto,
  quadroDaImagem,
  quadroDaDefinicao,
  quadroDoMapa,
  quadroDaLinhaDoTempo,
  quadroDoDueto,
  quadroDoEncerramento,
  type QuadroCompleto,
} from './ensaio_escuro/quadro_completo.ts';
import {
  leituraDaFrase,
  quandosDaFrase,
  leituraDaComparacao,
  quandosDaComparacao,
  leituraDaImagemTexto,
  quandosDaImagemTexto,
  leituraDaImagem,
  quandosDaImagem,
  leituraDaDefinicao,
  quandosDaDefinicao,
  leituraDoMapa,
  quandosDoMapa,
  leituraDaLinhaDoTempo,
  quandosDaLinhaDoTempo,
  leituraDoDueto,
  quandosDoDueto,
  leituraDoEncerramento,
  quandosDoEncerramento,
  type Leitura,
  type QuandosLidos,
} from './ensaio_escuro/leitura_das_cenas.ts';

type LugarPadraoDoSelo = (params: Record<string, unknown>, deitado: boolean) => LugarDoSelo;

// Sem obra, o selo vai ao lado do texto em 16:9 e acima dele em 9:16; a cena cede o espaço.
const doSelo = (comObra: LugarPadraoDoSelo): LugarPadraoDoSelo => (p, deitado) => {
  if (temObra(p)) return comObra(p, deitado);
  return deitado ? 'direita' : 'alto_direita';
};

const noCanto = doSelo(() => 'alto_direita');
// Com a obra ao lado do texto, o selo vai sobre a obra, no canto dela.
const sobreAObra = doSelo((p, deitado) => (deitado && p.lado !== 'direita' ? 'alto_esquerda' : 'alto_direita'));

export type FichaDeEfeito = {
  nome: string;
  diz: string;
  frase: string;
  pede: { parametro: string; forma: string }[];
  exemplo: string; // os parâmetros, prontos para copiar
  segundos_minimos: number;
  som: { nome: string; volume: number };
};

export type EspecificacaoCatalogoCena = {
  tipo: string;
  arquivo_fonte: string; // relativo a perfis/
  exemplo: ExemploCena;
  parametros: string[];
  arquivos_comuns?: string[]; // outros arquivos de que a cena depende (relativos a perfis/): entram no hash
  usa_tempo_da_fala?: boolean; // mudar o tempo de uma palavra refaz a cena
  usa_legendas?: boolean; // ligar ou desligar a legenda refaz a cena
  leitura?: Leitura; // o que há para ler na cena e quando: começo vazio e avisos de ritmo
  gesto_forte?: (params: Record<string, unknown>) => boolean; // quebra, chão que cai, troca ou auréola
  continua_o_momento?: (anterior: { tipo: string; params: Record<string, unknown> }, params: Record<string, unknown>) => boolean; // o mesmo momento forte da cena anterior
  efeito_usado?: (params: Record<string, unknown>) => string | null; // o que não se repete de um vídeo para outro
  efeitos_ao_alcance?: (params: Record<string, unknown>) => string[]; // o que a cena já pode usar
  segundos_minimos?: (params: Record<string, unknown>) => number; // a cena mais curta que mostra o que pede
  segundos_apos_a_palavra?: (params: Record<string, unknown>) => number; // o que a cena precisa depois do `quando_efeito`
  zooms_da_camera?: (params: Record<string, unknown>) => number[]; // o zoom de cada ponto escrito
  efeitos?: FichaDeEfeito[]; // o que `referencia efeitos` lista
  sons_da_cena?: (params: Record<string, unknown>) => RegraFoleyCena[]; // somam-se aos do perfil
  quandos_lidos?: QuandosLidos; // os `quando_` que a cena usa; os outros ganham aviso
  aceita_foto?: boolean; // recebe foto solta de input/ quando não tem imagem
  campos_de_imagem?: string[]; // sem dizer, só `imagem`
  usa_movimento?: boolean; // o movimento da obra depende das cenas vizinhas
  sem_nome_do_canal?: boolean;
  parametros_de_sintese?: string[]; // textos que não podem copiar a fala
  parametros_do_texto_grande?: string[]; // com citacao=true, não se repetem na legenda
  limites_de_caracteres?: Record<string, number>; // no lugar do limite do perfil
  instantes_dos_elementos?: InstantesDosElementos; // onde tocam os sons presos a um parâmetro
  quadro_completo?: QuadroCompleto; // primeiro quadro com tudo na tela (folha rápida); sem a regra, o último
  lugar_do_selo?: LugarPadraoDoSelo; // sem `lugar` no roteiro
  parametros_do_video?: string[]; // valem para o vídeo todo: cenas que discordam geram aviso
  padroes_do_video?: Record<string, string>; // o que vale na cena que não escreve o parâmetro
  // Valor fora de `aceitos` não recusa o roteiro: o `validar` avisa que o vídeo usa `padrao`.
  valores_com_padrao?: Record<string, { aceitos: readonly string[]; padrao: string }>;
  // Parâmetro que escolhe um desenho: a cena recebe `vez`, para não repetir o quadro da anterior.
  parametro_que_se_repete?: string;
  parametros_obrigatorios?: string[]; // sem eles o roteiro é recusado
  minimo_de_itens?: Record<string, number>; // itens de uma lista "a;b;c"; com menos, o roteiro é recusado
  // quadros das ações da cena, para o foley de regra com `acao`
  instantes_das_acoes?: (params: Record<string, unknown>, duracao: number, fps: number) => Record<string, number[]>;
  transicao_padrao?: TipoTransicao; // no lugar da do perfil, sem transição escrita
  exigencias?: (params: Record<string, unknown>) => string[]; // o que falta: o `validar` recusa
  texto_grande_dispensa_legenda?: boolean; // como `citacao=true`, sem o roteiro escrever
};

const COMUNS_DO_ENSAIO = [
  '../engine/roteiro/tempo_dos_elementos.ts',
  '_base/tela.ts',
  ...['comum.tsx', 'medidas.ts', 'medidas_do_carimbo.ts', 'texto.tsx', 'carimbo.tsx', 'imagem.ts', 'mascara.tsx', 'entrada.tsx', 'tom.ts', 'camadas.tsx', 'obra_cheia.tsx', 'movimento_da_obra.ts', 'sombra.tsx', 'claridade.ts', 'destaque.ts', 'tempos_das_cenas.ts', 'tempos_da_frase.ts', 'calculo_das_entradas.ts', 'obra_no_centro.ts'].map((a) => `ensaio_escuro/cenas/${a}`).concat('_base/enquadramento.ts', 'ensaio_escuro/leitura_das_cenas.ts'),
];

export const METADADOS_CENAS: Record<string, EspecificacaoCatalogoCena> = {
  ...CENAS_DO_ANUNCIO,
  ...CENAS_DO_EXPLICATIVO,
  ...CENAS_DA_OBRA,
  ...CENAS_DO_LANCAMENTO,
  ...CENAS_DO_ENSAIO_VIVO,
  colagem_duelo: {
    tipo: 'colagem_duelo',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_duelo.tsx',
    exemplo: {
      descricao:
        'Gancho em colagem de papel rasgado comparando dois movimentos opostos (ex.: Dólar recua × Ibovespa sobe +0,63%) com etiqueta central de gatilho.',
      segundos: 4.5,
      params: {
        boletim: 'BOLETIM DE PREGÃO • B3',
        status: 'REAÇÃO IMEDIATA',
        topo_chapeu: 'CÂMBIO COMERCIAL (USD/BRL)',
        topo_titulo: 'DÓLAR',
        topo_verbo: 'RECUA',
        topo_direcao: 'queda',
        topo_nota: 'MOEDA AMERICANA CEDE NO PREGÃO',
        base_chapeu: 'ÍNDICE BOVESPA • FECHAMENTO',
        base_titulo: 'IBOVESPA',
        base_verbo: 'SOBE',
        base_direcao: 'alta',
        base_valor: '+0,63%',
        etiqueta: 'GATILHO: EQUIPE ECONÔMICA',
      },
    },
    parametros: [
      'boletim="BOLETIM DE PREGÃO • B3": linha técnica superior',
      'status="REAÇÃO IMEDIATA": selo no canto direito',
      'topo_chapeu="CÂMBIO COMERCIAL": subtítulo do cartão superior',
      'topo_titulo="DÓLAR": indicador superior (1-2 palavras)',
      'topo_verbo="RECUA": verbo curto (RECUA, CAI, SOBE)',
      'topo_direcao=queda: queda ou alta',
      'topo_nota="MOEDA AMERICANA CEDE NO PREGÃO": nota inferior do cartão 1',
      'base_chapeu="ÍNDICE BOVESPA • FECHAMENTO": subtítulo do cartão inferior',
      'base_titulo="IBOVESPA": indicador inferior (1-2 palavras)',
      'base_verbo="SOBE": verbo curto',
      'base_direcao=alta: alta ou queda',
      'base_valor="+0,63%": número ou dado em destaque serif',
      'etiqueta="GATILHO: EQUIPE ECONÔMICA": fita escura central',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_jornal: {
    tipo: 'colagem_jornal',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_jornal.tsx',
    exemplo: {
      descricao:
        'Recorte de jornal com manchete grifada, gravura editorial, tira de teletipo e carimbo de borracha.',
      segundos: 4.8,
      params: {
        chapeu: 'O FATOR POLÍTICO-ECONÔMICO',
        caderno: 'CADERNO DE MERCADOS',
        edicao: 'EDIÇÃO EXTRA',
        selo: 'COLETIVA OFICIAL',
        destaque: 'COMANDO',
        manchete: 'define equipe econômica',
        resumo: 'Definição encerra especulação e sinaliza previsibilidade aos agentes.',
        icone: 'coletiva',
        despacho: 'DESPACHO: NOMES CONFIRMADOS',
        status_despacho: 'MERCADO REAGE',
        carimbo: 'EQUIPE ECONÔMICA',
        cor_carimbo: 'vermelho',
      },
    },
    parametros: [
      'chapeu="O FATOR POLÍTICO-ECONÔMICO": título de seção no topo',
      'caderno="CADERNO DE MERCADOS": cabeçalho esquerdo do jornal',
      'edicao="EDIÇÃO EXTRA": cabeçalho direito do jornal',
      'selo="COLETIVA OFICIAL": linha datilografada acima da manchete',
      'destaque="TRABUCO": termo inicial grifado com marcador dourado',
      'manchete="define comando econômico": continuação da manchete',
      'resumo="Frase objetiva de até 115 caracteres.": linha fina editorial',
      'icone=coletiva: gravura (coletiva, banco, grafico, industria, documento)',
      'despacho="DESPACHO: NOMES CONFIRMADOS": tira de teletipo',
      'status_despacho="MERCADO REAGE": tag à direita do teletipo',
      'carimbo="EQUIPE ECONÔMICA": carimbo de borracha (2-3 palavras)',
      'cor_carimbo=vermelho: vermelho, verde ou ouro',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_pilares: {
    tipo: 'colagem_pilares',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_pilares.tsx',
    exemplo: {
      descricao: 'Três fichas numeradas em papel sobrepostas explicando causas ou pilares.',
      segundos: 5.2,
      params: {
        chapeu: 'POR QUE O MERCADO REAGIU?',
        titulo: 'O tripé anunciado',
        p1_codigo: 'PASTA 01 • FISCAL',
        p1_titulo: 'FAZENDA & CONTAS',
        p1_detalhe: 'Âncora de gastos e trajetória da dívida',
        p2_codigo: 'PASTA 02 • MONETÁRIO',
        p2_titulo: 'MOEDA & JUROS',
        p2_detalhe: 'Coordenação técnica no controle da inflação',
        p3_codigo: 'PASTA 03 • REFORMAS',
        p3_titulo: 'PLANEJAMENTO',
        p3_detalhe: 'Destravamento de investimentos produtivos',
      },
    },
    parametros: [
      'chapeu="POR QUE O MERCADO REAGIU?": subtítulo superior dourado',
      'titulo="O tripé anunciado": título editorial em serif',
      'p1_codigo="PASTA 01 • FISCAL": código da 1ª ficha',
      'p1_titulo="FAZENDA & CONTAS": título curto da 1ª ficha',
      'p1_detalhe="Explicação curta de até 55 caracteres": detalhe da 1ª ficha',
      'p2_codigo="PASTA 02 • MONETÁRIO": código da 2ª ficha',
      'p2_titulo="MOEDA & JUROS": título curto da 2ª ficha',
      'p2_detalhe="Explicação curta de até 55 caracteres": detalhe da 2ª ficha',
      'p3_codigo="PASTA 03 • REFORMAS": código da 3ª ficha',
      'p3_titulo="PLANEJAMENTO": título curto da 3ª ficha',
      'p3_detalhe="Explicação curta de até 55 caracteres": detalhe da 3ª ficha',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_balanca: {
    tipo: 'colagem_balanca',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_balanca.tsx',
    exemplo: {
      descricao: 'Balança mecânica de precisão pesando dois fatores + gráfico de curva com marco e selo.',
      segundos: 5.0,
      params: {
        chapeu: 'A MECÂNICA DO PREGÃO',
        titulo: 'MENOS RISCO, MAIS BOLSA',
        esq_topo: 'PRÊMIO DE RISCO',
        esq_base: 'DÓLAR ▼',
        dir_topo: 'PREVISIBILIDADE',
        dir_base: 'COMANDO TÉCNICO',
        grafico_chapeu: 'FLUXO COMPRADOR NA B3',
        grafico_titulo: 'Ibovespa acelera após anúncio',
        marco: 'ANÚNCIO',
        direcao_curva: 'alta',
        selo_valor: '+0,63%',
      },
    },
    parametros: [
      'chapeu="A MECÂNICA DO PREGÃO": subtítulo superior',
      'titulo="MENOS RISCO, MAIS BOLSA": título forte em caixa alta',
      'esq_topo="PRÊMIO DE RISCO": prato esquerdo linha 1 (fator que cede)',
      'esq_base="DÓLAR ▼": prato esquerdo linha 2',
      'dir_topo="PREVISIBILIDADE": prato direito linha 1 (fator que vence)',
      'dir_base="EQUIPE TRABUCO": prato direito linha 2',
      'grafico_chapeu="FLUXO COMPRADOR NA B3": subtítulo do gráfico',
      'grafico_titulo="Ibovespa acelera após anúncio": título em serif do gráfico',
      'marco="ANÚNCIO": rótulo da linha tracejada vertical',
      'direcao_curva=alta: alta ou queda',
      'selo_valor="+0,63%": selo cravado no fim da curva',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  colagem_sintese: {
    tipo: 'colagem_sintese',
    arquivo_fonte: 'colagem_editorial/cenas/colagem_sintese.tsx',
    exemplo: {
      descricao: 'Fechamento editorial com dois cartões de saldo comparativo, nota de síntese e carimbo.',
      segundos: 4.6,
      params: {
        chapeu: 'SÍNTESE DO FECHAMENTO',
        titulo: 'O saldo do anúncio',
        c1_chapeu: 'MOEDA AMERICANA',
        c1_titulo: 'DÓLAR',
        c1_valor: '▼ Recuo',
        c1_cor: 'vermelho',
        c1_nota: 'Descompressão com fim da incerteza',
        c2_chapeu: 'BOLSA BRASILEIRA',
        c2_titulo: 'IBOVESPA',
        c2_valor: '+0,63%',
        c2_cor: 'verde',
        c2_nota: 'Entrada de fluxo comprador',
        nota_titulo: 'LEITURA DA MESA:',
        nota_texto: 'O anúncio trocou dúvida por direção.',
        carimbo: 'SINAL AO MERCADO',
        cor_carimbo: 'verde',
      },
    },
    parametros: [
      'chapeu="SÍNTESE DO FECHAMENTO": subtítulo superior',
      'titulo="O saldo do anúncio": título principal em serif',
      'c1_chapeu="MOEDA AMERICANA": subtítulo do cartão esquerdo',
      'c1_titulo="DÓLAR": título do cartão esquerdo',
      'c1_valor="▼ Recuo": saldo curto do cartão esquerdo',
      'c1_cor=vermelho: vermelho, verde ou ouro',
      'c1_nota="Nota curta de até 48 caracteres": rodapé do cartão esquerdo',
      'c2_chapeu="BOLSA BRASILEIRA": subtítulo do cartão direito',
      'c2_titulo="IBOVESPA": título do cartão direito',
      'c2_valor="+0,63%": saldo curto do cartão direito',
      'c2_cor=verde: verde, vermelho ou ouro',
      'c2_nota="Nota curta de até 48 caracteres": rodapé do cartão direito',
      'nota_titulo="LEITURA DA MESA:": cabeçalho da ficha final',
      'nota_texto="Conclusão madura de até 115 caracteres.": síntese editorial',
      'carimbo="SINAL AO MERCADO": carimbo final (2-3 palavras)',
      'cor_carimbo=verde: verde, vermelho ou ouro',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  termostato: {
    tipo: 'termostato',
    arquivo_fonte: 'colagem_editorial/cenas/termostato.tsx',
    exemplo: {
      descricao:
        'Metáfora em colagem de papel: termômetro de pressão/preços subindo, mostrador girando da zona verde para a vermelha e carimbo.',
      segundos: 7.3,
      params: {
        chapeu: 'UM TERMOSTATO',
        rotulo_termometro: 'PREÇOS',
        palavra_destaque: 'Selic',
        carimbo: 'AUMENTA',
      },
    },
    parametros: [
      'chapeu="UM TERMOSTATO": título superior',
      'rotulo_termometro="PREÇOS": rótulo vertical ao lado do tubo',
      'palavra_destaque="Selic": palavra em serif abaixo do mostrador',
      'carimbo="AUMENTA": carimbo vermelho de impacto',
      'legenda_tira="": frases separadas por ; (apenas modo sem voz)',
      'destaque_tira="": palavras para destacar na tira',
    ],
  },
  doc_abertura: {
    tipo: 'doc_abertura',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Capa de capítulo documental adaptada ao tema do perfil (9:16 e 16:9).',
      segundos: 4.5,
      params: { chapeu: 'CAPÍTULO 01', titulo: 'A Arquitetura da Decisão', subtitulo: 'O momento em que a história mudou de direção' },
    },
    parametros: [
      'chapeu="CAPÍTULO 01": marcador superior em destaque',
      'titulo="Título Principal": título de abertura (até 55 caracteres)',
      'subtitulo="Subtítulo opcional": linha complementar (até 90 caracteres)',
    ],
  },
  doc_citacao: {
    tipo: 'doc_citacao',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Frase de impacto ou citação revelada palavra por palavra com termos em destaque.',
      segundos: 5,
      params: { texto: 'Consistência não vem de inspiração. Vem de método.', destaque: 'consistência método', autor: 'Nota Editorial' },
    },
    parametros: [
      'texto="Frase forte e enxuta": citação principal (até 110 caracteres)',
      'destaque="palavra1 palavra2": termos que recebem a cor de destaque do perfil',
      'autor="Autor ou Fonte": assinatura opcional',
      'alinhamento=centro: centro ou esquerda',
    ],
  },
  doc_topicos: {
    tipo: 'doc_topicos',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Lista numerada progressiva de 2 a 4 pontos-chave no ritmo da explicação.',
      segundos: 6,
      params: { titulo: 'Os três movimentos decisivos', itens: 'Controle do risco imediato;Reorganização das metas;Sinal claro aos agentes' },
    },
    parametros: [
      'titulo="Título da lista": cabeçalho superior',
      'itens="Ponto 1;Ponto 2;Ponto 3": 2 a 4 itens curtos separados por ;',
    ],
  },
  doc_dado: {
    tipo: 'doc_dado',
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Número ou indicador estatístico gigante com rótulo e contexto.',
      segundos: 4.5,
      params: { valor: '+0,63%', rotulo: 'de alta no fechamento do Ibovespa', contexto: 'Reação imediata à definição da equipe econômica.' },
    },
    parametros: [
      'valor="92%": número curto de alto impacto',
      'unidade="": unidade opcional ao lado do valor',
      'rotulo="Explicação direta do número": título abaixo do dado',
      'contexto="Contexto complementar curto": nota opcional',
    ],
  },
  doc_foto_cheia: {
    tipo: 'doc_foto_cheia',
    aceita_foto: true,
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Fotografia em destaque com movimento Ken Burns suave e moldura do perfil.',
      segundos: 5.5,
      params: { imagem: '', busca_imagem: 'stock exchange trading floor', legenda: 'Pregão reage à definição de nomes', fonte: 'ACERVO PÚBLICO', movimento: 'zoom_in' },
    },
    parametros: [
      'imagem="originais/foto.jpg": caminho relativo no projeto ou acervo (vazio se usar busca_imagem)',
      'busca_imagem="termo em ingles": termo para buscar foto livre caso imagem não seja informada',
      'legenda="Legenda editorial curta": descrição na base da moldura',
      'fonte="FONTE / ANO": crédito curto',
      'movimento=zoom_in: zoom_in, zoom_out, pan_direita ou pan_esquerda',
    ],
  },
  doc_foto_texto: {
    tipo: 'doc_foto_texto',
    aceita_foto: true,
    arquivo_fonte: '_base/cenas_documentario.tsx',
    exemplo: {
      descricao: 'Composição dividida entre fotografia emoldurada pelo perfil e análise editorial.',
      segundos: 6,
      params: {
        imagem: '',
        busca_imagem: 'central bank building architecture',
        fonte: 'ANÁLISE',
        titulo: 'Previsibilidade no comando',
        texto: 'A definição antecipada reduz a volatilidade e destrava decisões de investimento.',
        lado: 'esquerda',
      },
    },
    parametros: [
      'imagem="originais/foto.jpg": caminho relativo da foto (vazio se usar busca_imagem)',
      'busca_imagem="termo em ingles": termo para busca automática caso não haja foto local',
      'fonte="CATEGORIA / DATA": etiqueta curta acima do título',
      'titulo="Título analítico curto": até 48 caracteres',
      'texto="Explicação editorial clara": até 135 caracteres',
      'lado=esquerda: esquerda ou direita (em 16:9)',
      'movimento=zoom_in: zoom_in ou zoom_out',
    ],
  },
  ensaio_frase: {
    tipo: 'ensaio_frase',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDaFrase,
    quadro_completo: quadroDaFrase,
    leitura: leituraDaFrase,
    quandos_lidos: quandosDaFrase,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_frase.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat([]),
    usa_movimento: true,
    parametros_de_sintese: ['texto', 'resposta'],
    limites_de_caracteres: { texto: 110, significado: 60 },
    parametros_do_texto_grande: ['texto', 'resposta'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Frase de impacto no centro: cada palavra entra quando é dita.',
      segundos: 5,
      params: {
        chapeu: 'MOTIVO 1',
        texto: 'Quem nunca duvida só repete o que ouviu.',
        destaque: 'duvida',
      },
    },
    parametros: [
      'termo="Palavra" (até 24) e significado="O que quer dizer" (até 60): entram juntos (quando_termo)',
      'movimento=nenhum: para a obra (ou aproximar, afastar, esquerda, direita)',
      'luz=1: de 0.5 a 2, para uma obra escura',
      'tom=sepia: liga o tom sépia',
      'texto="Frase": até 110 caracteres',
      'destaque="palavras": em amarelo com sublinhado',
      'imagem="originais/foto.jpg" ou busca_imagem="termo em ingles": fundo escurecido',
      'risco="palavras": riscadas em vermelho quando a fala diz a última (quando_risco)',
      'credito="Autor, licença": no canto, quando há imagem',
      'foco="x,y" (0 a 1) e zoom=1 (1 a 3): o ponto da imagem que fica na tela',
      'resposta="Não.": até 20 caracteres, em vermelho',
      'chapeu="MOTIVO 1": linha curta acima',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_comparacao: {
    tipo: 'ensaio_comparacao',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDaComparacao,
    quadro_completo: quadroDaComparacao,
    leitura: leituraDaComparacao,
    quandos_lidos: quandosDaComparacao,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_comparacao.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat([]),
    parametros_de_sintese: ['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto'],
    parametros_do_texto_grande: ['esq_titulo', 'dir_titulo'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Dois quadros lado a lado, com carimbo e foco em um lado.',
      segundos: 7,
      params: {
        esq_titulo: 'Opinião',
        esq_texto: 'o que me parece',
        dir_titulo: 'Saber',
        dir_texto: 'o que posso mostrar',
        carimbo: 'NÃO É PROVA',
        carimbo_lado: 'esquerda',
        foco: 'direita',
      },
    },
    parametros: [
      'esq_titulo / dir_titulo: até 18 caracteres',
      'esq_texto / dir_texto: até 60 caracteres',
      'carimbo="NÃO É PROVA": até 22 caracteres',
      'carimbo_lado=esquerda: esquerda ou direita',
      'foco=: esquerda, direita ou vazio (o outro lado escurece)',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita (também quando_foco)',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_imagem_texto: {
    tipo: 'ensaio_imagem_texto',
    lugar_do_selo: sobreAObra,
    instantes_dos_elementos: instantesDaImagemTexto,
    quadro_completo: quadroDaImagemTexto,
    leitura: leituraDaImagemTexto,
    quandos_lidos: quandosDaImagemTexto,
    aceita_foto: true,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_imagem_texto.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/medidas_da_coluna.ts', 'ensaio_escuro/cenas/marca_x.tsx']),
    usa_movimento: true,
    parametros_de_sintese: ['titulo', 'texto'],
    limites_de_caracteres: { significado: 60 },
    parametros_do_texto_grande: ['titulo'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Imagem emoldurada ao lado de título, texto e carimbo.',
      segundos: 7,
      params: {
        imagem: '',
        busca_imagem: 'antique engraving old library',
        chapeu: 'UM HÁBITO ANTIGO',
        titulo: 'Ler devagar é pensar junto',
        destaque: 'pensar',
        texto: 'A pressa entrega a conclusão pronta. A leitura lenta pede a sua.',
      },
    },
    parametros: [
      'termo="Palavra" (até 24) e significado="O que quer dizer" (até 60): entram juntos (quando_termo)',
      'movimento=nenhum: para a obra (ou aproximar, afastar, esquerda, direita)',
      'luz=1: de 0.5 a 2, para uma obra escura',
      'tom=sepia: liga o tom sépia',
      'imagem="originais/foto.jpg" ou busca_imagem="termo em ingles"',
      'credito="Autor, licença": pequeno, junto da imagem',
      'lado=esquerda: esquerda ou direita (16:9)',
      'marca=x: X vermelho sobre a imagem (quando_marca, quando_marca_some)',
      'chapeu, titulo (até 60), destaque, texto (até 140), carimbo (até 22)',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_imagem: {
    tipo: 'ensaio_imagem',
    lugar_do_selo: doSelo((p, deitado) => (p.modo === 'cheia' ? 'alto_direita' : sobreAObra(p, deitado))),
    instantes_dos_elementos: instantesDaImagem,
    quadro_completo: quadroDaImagem,
    leitura: leituraDaImagem,
    quandos_lidos: quandosDaImagem,
    aceita_foto: true,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_imagem.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/imagem_inteira.tsx', 'ensaio_escuro/cenas/imagem_cheia.tsx', 'ensaio_escuro/cenas/textos_da_imagem.ts']),
    usa_movimento: true,
    parametros_de_sintese: ['titulo', 'texto', 'faixa'],
    limites_de_caracteres: { titulo: 40, texto: 60, significado: 60 },
    parametros_do_texto_grande: ['titulo', 'faixa'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Imagem inteira no centro, sobre ela mesma desfocada, com faixa e carimbo.',
      segundos: 5,
      params: {
        imagem: '',
        busca_imagem: 'antique engraving ancient ruins',
        faixa: 'O que o tempo não apagou',
        carimbo: 'MITO',
      },
    },
    parametros: [
      'chapeu="Rótulo": linha curta acima do título',
      'termo="Palavra" (até 24) e significado="O que quer dizer" (até 60): entram juntos (quando_termo)',
      'movimento=nenhum: para a obra (ou aproximar, afastar, esquerda, direita)',
      'luz=1: de 0.5 a 2, para uma obra escura',
      'tom=sepia: liga o tom sépia',
      'imagem="originais/foto.jpg" ou busca_imagem="termo em ingles"',
      'credito="Autor, licença"',
      'faixa="Frase curta": até 60 caracteres',
      'modo=inteira: inteira ou cheia (a imagem cobre a tela)',
      'foco="x,y": ponto da imagem no modo cheia, de 0 a 1',
      'zoom=1: de 1 a 3, no modo cheia',
      'titulo="Título": até 40 caracteres',
      'texto="Frase": até 60 caracteres',
      'carimbo="MITO": até 22 caracteres',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_definicao: {
    tipo: 'ensaio_definicao',
    lugar_do_selo: sobreAObra,
    instantes_dos_elementos: instantesDaDefinicao,
    quadro_completo: quadroDaDefinicao,
    leitura: leituraDaDefinicao,
    quandos_lidos: quandosDaDefinicao,
    aceita_foto: true,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_definicao.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/medidas_da_coluna.ts']),
    usa_movimento: true,
    parametros_de_sintese: ['texto'],
    limites_de_caracteres: { texto: 110, significado: 90 },
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Cartão de definição de uma palavra, ao lado de uma obra.',
      segundos: 7,
      params: {
        busca_imagem: 'antique engraving philosopher',
        chapeu: 'DEFINIÇÃO',
        termo: 'Filosofar',
        origem: 'do grego',
        significado: 'Pensar com método sobre o que ainda não tem resposta certa.',
      },
    },
    parametros: [
      'imagem="originais/foto.jpg" ou busca_imagem="termo em ingles"',
      'credito="Autor, obra"',
      'chapeu="DEFINIÇÃO": rótulo do cartão',
      'termo="Palavra": até 24 caracteres',
      'origem="do grego": idioma, até 20',
      'significado="O que quer dizer": até 90 caracteres',
      'texto="Frase": até 110 caracteres',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'movimento=nenhum: para a obra (ou aproximar, afastar, esquerda, direita)',
      'luz=1: de 0.5 a 2, para uma obra escura',
      'tom=sepia: liga o tom sépia',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_mapa: {
    tipo: 'ensaio_mapa',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDaEntrada,
    quadro_completo: quadroDoMapa,
    leitura: leituraDoMapa,
    quandos_lidos: quandosDoMapa,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_mapa.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/mapa_posicoes.ts', 'ensaio_escuro/cenas/parametros.ts']),
    parametros_de_sintese: ['centro'],
    parametros_do_texto_grande: ['centro'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Mapa de ideias: um centro e de 2 a 4 ramos com itens.',
      segundos: 8,
      params: {
        centro: 'Saber algo',
        ramos: 'Crença: aceitar, repetir; Razão: perguntar, conferir, mudar',
        alerta: 'Crença',
      },
    },
    parametros: [
      'centro="Ideia": até 30 caracteres',
      'ramos="Título: item, item; Título: item": 2 a 4 ramos, até 3 itens',
      'alerta="Título": ramo em vermelho',
      'quando_ramos="palavra;palavra": uma por ramo, na ordem',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_linha_tempo: {
    tipo: 'ensaio_linha_tempo',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDaEntrada,
    quadro_completo: quadroDaLinhaDoTempo,
    leitura: leituraDaLinhaDoTempo,
    quandos_lidos: quandosDaLinhaDoTempo,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_linha_tempo.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/linha_eventos.tsx', 'ensaio_escuro/cenas/parametros.ts']),
    parametros_de_sintese: ['titulo', 'subtitulo'],
    parametros_do_texto_grande: ['titulo'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Linha do tempo com 2 a 5 datas.',
      segundos: 8,
      params: {
        titulo: 'Uma pergunta que atravessa séculos',
        subtitulo: 'três maneiras de duvidar',
        eventos: 'séc. IV a.C.|Sócrates pergunta até o fim;1641|Descartes duvida de tudo;1748|Hume desconfia do hábito',
        alerta: '1641',
      },
    },
    parametros: [
      'titulo="Título": até 60 caracteres',
      'subtitulo="Linha de apoio": até 90 caracteres',
      'eventos="1277|texto;1323|texto": 2 a 5',
      'alerta="1277": datas em vermelho, separadas por vírgula',
      'quando_eventos="palavra;palavra": uma por evento, na ordem',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_dueto: {
    tipo: 'ensaio_dueto',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDoDueto,
    quadro_completo: quadroDoDueto,
    leitura: leituraDoDueto,
    quandos_lidos: quandosDoDueto,
    aceita_foto: true,
    campos_de_imagem: ['esq_imagem', 'dir_imagem'],
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_dueto.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat(['ensaio_escuro/cenas/dueto_medidas.ts']),
    parametros_de_sintese: ['esq_texto', 'dir_texto', 'final_titulo', 'final_texto'],
    parametros_do_texto_grande: ['esq_texto', 'dir_texto', 'final_titulo', 'final_texto'],
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Duas imagens lado a lado; a da direita cresce até a tela cheia.',
      segundos: 9,
      params: {
        esq_busca_imagem: 'antique painting prayer',
        esq_texto: 'Quem reza confia.',
        dir_busca_imagem: 'antique painting scientific experiment',
        dir_texto: 'Quem repete também.',
        final_titulo: 'Isso faz sentido?',
        final_texto: 'Só aceitar não basta.',
      },
    },
    parametros: [
      'luz=1: de 0.5 a 2; tom=sepia: liga o sépia',
      'esq_imagem / dir_imagem="originais/foto.jpg" ou esq_busca_imagem / dir_busca_imagem="termo em ingles"',
      'esq_texto / dir_texto: até 40 caracteres; a imagem da direita entra com o dir_texto',
      'final_titulo: até 30 caracteres; a imagem da direita cresce quando a fala chega a ele',
      'final_texto: até 40 caracteres',
      'quando_cresce="palavra": muda o momento do crescimento',
      'credito="Autor, licença"',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
  ensaio_encerramento: {
    tipo: 'ensaio_encerramento',
    lugar_do_selo: noCanto,
    instantes_dos_elementos: instantesDaEntrada,
    quadro_completo: quadroDoEncerramento,
    leitura: leituraDoEncerramento,
    quandos_lidos: quandosDoEncerramento,
    arquivo_fonte: 'ensaio_escuro/cenas/ensaio_encerramento.tsx',
    arquivos_comuns: COMUNS_DO_ENSAIO.concat([]),
    sem_nome_do_canal: true,
    usa_tempo_da_fala: true,
    usa_legendas: true,
    exemplo: {
      descricao: 'Encerramento com a marca e o nome do canal.',
      segundos: 4,
      params: { titulo: 'Nome do canal' },
    },
    parametros: [
      'imagem="originais/marca.png": marca do canal (opcional)',
      'titulo="Nome do canal": até 30 caracteres',
      'quando_<elemento>="palavra" ou "palavra#2": o elemento entra quando a palavra é dita',
      'entrada=corte: corte, direita, sobe ou circulo',
    ],
  },
};

export function listarTodasCenas(): EspecificacaoCatalogoCena[] {
  return Object.values(METADADOS_CENAS);
}

export function listarCenasDoPerfil(tiposPermitidos: string[]): EspecificacaoCatalogoCena[] {
  return tiposPermitidos
    .map((t) => METADADOS_CENAS[t])
    .filter((c): c is EspecificacaoCatalogoCena => Boolean(c));
}

export function caminhoRelativoFonteCena(tipo: string): string {
  return METADADOS_CENAS[tipo]?.arquivo_fonte ?? '_base/cenas_documentario.tsx';
}

// Arquivos que decidem quando cada elemento das cenas do ensaio entra: mudar um refaz os sons.
const TEMPOS_DO_ENSAIO = [
  'cenas/tempos_das_cenas.ts', 'cenas/tempos_da_frase.ts', 'cenas/calculo_das_entradas.ts', 'cenas/parametros.ts',
  'cenas/destaque.ts', 'cenas/textos_da_imagem.ts', 'leitura_das_cenas.ts', 'instantes_dos_elementos.ts',
].map((a) => `ensaio_escuro/${a}`);

export const arquivosDeTempoDaCena = (tipo: string): string[] => (METADADOS_CENAS[tipo]?.leitura ? TEMPOS_DO_ENSAIO : []);
