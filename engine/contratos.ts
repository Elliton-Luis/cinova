// Contratos puros entre ENGINE, VIDEO PROFILES, CABINE e ADAPTADORES.
// A engine nunca conhece nomes ou regras especificas de perfis: tudo passa por estes tipos.

export type ProporcaoTela = '9:16' | '16:9';

export type FormatoVideo = {
  proporcao: ProporcaoTela;
  largura: number;
  altura: number;
  fps: number;
};

export type TipoTransicao =
  | 'corte'
  | 'fade'
  | 'dissolve'
  | 'deslizar_cima'
  | 'deslizar_lado'
  | 'zoom_suave';

export type TexturaFundo =
  | 'papel_colagem'
  | 'cinema_escuro'
  | 'mesa_arquivo'
  | 'grade_tecnica';

export type MolduraFoto =
  | 'recorte_papel'
  | 'cinema_vinheta'
  | 'ficha_arquivo'
  | 'geometrica_limpa';

export type TemaVisualPerfil = {
  eh_claro: boolean;
  fundo: string;
  fundo_secundario: string;
  superficie: string;
  borda: string;
  texto: string;
  texto_suave: string;
  destaque: string;
  destaque_secundario?: string;
  fonte_chapeu: string;
  fonte_titulo: string;
  fonte_numero: string;
  fonte_corpo: string;
  peso_titulo?: number;
  peso_corpo?: number;
  caixa_alta_chapeu?: boolean;
  textura: TexturaFundo;
  moldura_foto: MolduraFoto;
};

export type ConfigLegendaPerfil = {
  estilo?: 'frases'; // legenda por frase, numa caixa, com a fonte do projeto
  modo: 'tira_papel' | 'editorial_limpa' | 'desativada';
  fonte: string;
  tamanho: number;
  cor: string;
  destaque: string;
  caixa_alta?: boolean;
  contorno?: number;
};

export type RegraFoleyCena = {
  som: string;
  em_s?: number;
  em_fracao?: number; // ex.: 0.56 = 56% da duracao da cena (limitado por max_em_s se informado)
  max_em_s?: number;
  volume: number;
  duracao_s?: number;
  acao?: string; // toca em cada quadro dessa ação, informado pela ficha da cena
  com?: string; // nome de um parâmetro da cena: toca quando o elemento dele aparece
  valor?: string; // com `com`: só com esse valor do parâmetro
  prioridade?: number; // no conflito de intervalo, o maior ganha
};

// Música medida e teto dos efeitos. Sem o bloco, a mixagem é a padrão.
export type MixagemPerfil = {
  musica_abaixo_da_voz_db: number;
  musica_reducao_razao: number;
  musica_reducao_limite: number;
  efeito_pico_max_dbfs: number;
  som_do_filme_abaixo_da_voz_db?: number; // projetor e chiado; sem o campo, 16
  intervalo_min_s?: number; // entre dois sons automáticos
  efeitos_max_por_minuto?: number; // acima disso o `validar` avisa
};

export type CriteriosQualidadePerfil = {
  lufs_alvo_com_voz: number;
  tolerancia_lufs: number;
  lufs_min_sem_voz: number;
  true_peak_max_dbtp: number;
  margem_min_fala_fundo_db: number;
  brilho_min_yavg: number;
  brilho_max_yavg: number;
  max_cenas?: number;
  min_cenas?: number;
  max_chars_param?: Record<string, number>;
};

// Desenhos da montagem final, por cima de todas as cenas.
export type SobreposicaoPerfil = {
  linha_de_progresso?: { cor: string };
  nome_do_canal?: { cor: string; cor_do_marcador: string };
};

export type PerfilVideo = {
  sobreposicao?: SobreposicaoPerfil;
  id: string;
  nome: string;
  descricao: string;
  proporcao_padrao: ProporcaoTela;
  fps_padrao: number;
  grao_1080p: number;
  vinheta: number;
  filme_antigo?: number; // força do filme antigo, de 0 a 1
  transicao_padrao: TipoTransicao;
  usa_gancho_overlay?: boolean;
  exige_fala_por_padrao?: boolean;
  exige_musica_por_padrao?: boolean;
  tema: TemaVisualPerfil;
  legenda: ConfigLegendaPerfil;
  frases_da_demonstracao?: string[]; // o `validar` avisa quando um roteiro repete uma delas
  cenas_permitidas: string[];
  foley_padrao: Record<string, RegraFoleyCena[]>;
  mixagem?: MixagemPerfil;
  selos?: { logo_automatico?: boolean };
  ritmo?: { min_s: number; max_s: number; avisa_no_validar?: boolean }; // o `plano` avisa a cena fora destes limites
  avisos_da_tela?: {
    leitura?: { textos: string[]; min_s: number; min_s_por_cena?: Record<string, number> }; // tempo mínimo do texto com `quando_`
    cartoes?: { sempre: string[]; sem_imagem: string[] };
    max_sem_gesto_s?: number;
    gestos_fortes?: string; // o que o aviso de trecho parado manda pôr, nas palavras do perfil
    momentos?: { maximo: number; ate_s: number; mais_um_a_cada_s: number }; // `maximo` até `ate_s`; depois cresce
  };
  avisa_comeco?: boolean; // o `plano` avisa um começo fraco
  thumb?: {
    estilos?: string[];
    cor_forte?: string;
    cor_do_carimbo?: string;
    fonte_forte?: string;
    fonte_papel?: string;
  };
  qualidade: CriteriosQualidadePerfil;
  regras_md?: string; // carregado automaticamente de perfis/<id>/REGRAS.md
};

// ---------- Roteiro e Timeline (em memoria / manifesto) ----------

export type ConfigVozRoteiro = {
  provedor: 'kokoro' | 'magpie';
  voz: string;
  idioma?: string;
  velocidade?: number;
  cor?: string;
};

export type FalaCena = {
  quem: string;
  texto: string;
  pausa_antes?: number;
};

export type SomCena = {
  som: string;
  em?: number;
  quando?: string; // "palavra" ou "palavra#2" da fala da cena
  volume?: number;
  duracao?: number | 'cena';
};

export type LugarDoSelo = 'alto_esquerda' | 'alto_direita' | 'baixo_direita' | 'direita' | 'centro';

// Linha "@ selo" do roteiro, como foi escrita: o `validar` confere os valores.
export type SeloCena = { imagem?: string; logo?: string; quando?: string; ate?: string; lugar?: string };

export type CenaRoteiro = {
  id: string;
  tipo: string;
  duracao_min?: number;
  transicao?: TipoTransicao;
  params: Record<string, unknown>;
  falas: FalaCena[];
  sons: SomCena[];
  selos?: SeloCena[];
  pausa?: number; // segundos depois da fala; não vai para `params`
  pausa_recusada?: string; // o `pausa=` escrito que não vale
  busca_imagem?: string; // consulta opcional para adaptador de imagens quando faltar foto local
};

export type RoteiroParsed = {
  canal?: string;
  idioma?: string;
  titulo: string;
  perfil: string;
  formato: FormatoVideo;
  audio_externo?: string; // caminho relativo ao projeto (ex.: originais/voz.mp3)
  musica?: { arquivo: string; volume: number; medir_volume?: true }; // `medir_volume`: o roteiro não disse
  sem_musica?: boolean; // `musica: nenhuma`: pedido de vídeo sem música
  legendas: boolean;
  filme_antigo?: number; // vale mais que o do perfil
  som_do_filme?: boolean; // `som_do_filme: nao` cala o projetor e o chiado
  sem_logos?: true; // `logos: nenhum`: sem logo automático
  vozes: Record<string, ConfigVozRoteiro>;
  cenas: CenaRoteiro[];
};

export type PalavraAlinhada = [number, number] | null; // [frame_ini, frame_fim] relativo ao inicio da fala

export type FalaTimeline = {
  id: string;
  arquivo: string;
  quem: string;
  texto: string;
  inicio: number; // frame absoluto
  duracao: number; // frames
  palavras?: PalavraAlinhada[];
  termos?: string[]; // só em texto sem espaços
  legenda_ate?: number; // quadro em que a legenda some, antes de uma pausa
};

// Tempo sem fala que o roteiro acrescenta. `voz_s`: onde o áudio único é cortado.
export type PausaTimeline = { inicio: number; duracao: number; voz_s?: number };

export type SomTimeline = {
  arquivo: string; // caminho relativo a pasta de sons ou projeto
  inicio: number; // frame absoluto
  duracao?: number; // frames
  volume: number;
};

// Janela do projetor ou do chiado. Tempos em quadros; `volume` é a força do filme.
export type SomDoFilmeTimeline = {
  arquivo: string;
  inicio: number;
  duracao: number;
  entrada: number;
  saida: number;
  volume: number;
};

export type SeloTimeline = {
  tipo: 'print' | 'carta';
  imagem: string; // no projeto ou em assets/
  entra: number; // quadros desde o começo da cena
  sai: number;
  lugar: LugarDoSelo;
  lugar_padrao?: true; // o roteiro não disse o lugar: a cena pode ceder espaço
  fica_na_tela?: true; // só na folha rápida: o selo não sai
};

export type CenaTimeline = {
  id: string;
  tipo: string;
  transicao: TipoTransicao;
  params: Record<string, unknown>;
  inicio: number; // frame absoluto
  duracao: number; // frames
  vez?: number; // cenas anteriores com o mesmo valor de `parametro_que_se_repete`
  selos?: SeloTimeline[];
};

export type TimelineProjeto = {
  canal?: string;
  sobreposicao?: SobreposicaoPerfil;
  titulo: string;
  perfil: string;
  formato: FormatoVideo;
  duracao: number; // total em frames
  tema: TemaVisualPerfil;
  legenda: ConfigLegendaPerfil;
  legendas: boolean;
  grao_1080p: number;
  vinheta: number;
  filme_antigo?: number; // força, de 0 a 1; sem o campo, sem efeito
  metodo_alinhamento?: string;
  audio_unico?: string; // quando sincronizado com 1 audio externo inteiro (ElevenLabs)
  musica?: { arquivo: string; volume: number; medir_volume?: true };
  pausas?: PausaTimeline[];
  musica_abaixo_da_voz_db?: number; // medido na mixagem
  cenas: CenaTimeline[];
  falas: FalaTimeline[];
  sons: SomTimeline[];
  sons_do_filme?: SomDoFilmeTimeline[];
};

// ---------- Estado do Pipeline, Qualidade e Armazenamento ----------

export type EtapaId =
  | 'ingestao'
  | 'roteiro'
  | 'audio'
  | 'midia'
  | 'previa'
  | 'qualidade'
  | 'final';

export type StatusEtapa = 'pendente' | 'rodando' | 'pausado' | 'concluido' | 'erro';

export type EstadoEtapa = {
  status: StatusEtapa;
  progresso_pct: number;
  hash_entrada?: string;
  // Só na etapa `final`: as regras de tempo com que o MP4 foi feito.
  versao_dos_tempos?: string;
  detalhe?: string;
  iniciado_em?: string;
  concluido_em?: string;
  erro?: string;
};

export type ModoVozProjeto = 'externo' | 'sem_voz' | 'tts_kokoro' | 'tts_magpie';

export type StatusProjeto =
  | 'aguardando_roteiro'
  | 'aguardando_audio'
  | 'em_producao'
  | 'em_revisao'
  | 'aprovado'
  | 'erro';

export type ItemVerificacaoQualidade = {
  codigo: string;
  categoria: 'audio' | 'video' | 'roteiro';
  status: 'ok' | 'aviso' | 'falha';
  mensagem: string;
  valor_medido?: number | string;
  limite_esperado?: string;
};

export type RelatorioQualidade = {
  avaliado_em: string;
  alvo_avaliado: 'previa' | 'final';
  aprovavel: boolean;
  metricas: {
    duracao_video_s: number;
    duracao_audio_s: number;
    largura: number;
    altura: number;
    fps: number;
    bitrate_kbps: number;
    lufs_integrado: number | null;
    true_peak_dbtp: number | null;
    margem_fala_fundo_db: number | null;
    brilho_medio_yavg: number | null;
  };
  itens: ItemVerificacaoQualidade[];
};

export type AssetProjeto = {
  id: string;
  tipo: 'imagem' | 'som' | 'musica' | 'audio_voz';
  caminho_no_projeto: string;
  origem: string;
  licenca?: string;
  tags?: string[];
  reutilizavel: boolean;
  promovido_em_assets?: string;
  automatica?: true; // veio de busca automática: não conta como foto avulsa
};

export type ImagemDaCena = { caminho: string; busca?: string };

export type QuadroSegmentoPreview = {
  cena_id: string;
  tipo: string;
  duracao_s: number;
  miniatura?: string; // caminho relativo ao projeto
  escala_renderizada?: number;
};

export type ManifestoProjeto = {
  versao: 1;
  id: string;
  slug: string;
  titulo: string;
  perfil: string;
  proporcao: ProporcaoTela;
  modo_voz: ModoVozProjeto;
  tema_inicial?: string;
  idioma: string;
  duracao_alvo_s: number;
  status: StatusProjeto;
  criado_em: string;
  atualizado_em: string;
  aprovado_em?: string;
  intermediarios_limpos?: boolean;
  etapas: Record<EtapaId, EstadoEtapa>;
  segmentos: QuadroSegmentoPreview[];
  assets: AssetProjeto[];
  imagens_por_cena?: Record<string, ImagemDaCena>;
  caminhos: {
    pasta_projeto: string;
    roteiro: string;
    locucao_elevenlabs?: string;
    audio_original?: string;
    audio_final?: string;
    previa_mp4?: string;
    previa_cena_mp4?: string;
    folha_contato?: string;
    qualidade_json?: string;
    output_final_mp4?: string;
  };
  qualidade?: RelatorioQualidade;
};

// ---------- Contratos dos Adaptadores Substituiveis ----------

export type MensagemChat = { role: 'system' | 'user' | 'assistant'; content: string };

export type AdaptadorTexto = {
  nome: string;
  disponivel(): boolean;
  listarModelos?(): Promise<string[]>;
  gerar(mensagens: MensagemChat[], modelo?: string): Promise<string>;
};

export type ResultadoBuscaImagem = {
  id_externo: string;
  titulo: string;
  url_download: string;
  url_pagina?: string;
  autor?: string;
  licenca: string;
  largura?: number;
  altura?: number;
  provedor: string;
};

export type AdaptadorImagem = {
  nome: string;
  disponivel(): boolean;
  buscar(consulta: string, limite?: number): Promise<ResultadoBuscaImagem[]>;
};

export type EscopoLimpeza =
  | 'intermediarios'
  | 'assets_baixados'
  | 'projetos_e_outputs'
  | 'configuracoes'
  | 'lives';
