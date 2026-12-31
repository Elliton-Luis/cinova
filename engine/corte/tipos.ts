import type { FalhaDeExtracao } from '../audio/bruto/falha_de_extracao.ts';

export const QUADROS_POR_SEGUNDO = 30;
export const emQuadros = (segundos: number): number => Math.round(segundos * QUADROS_POR_SEGUNDO);
export const TAXA_DO_SOM = 48_000;
export const AMOSTRAS_POR_QUADRO = TAXA_DO_SOM / QUADROS_POR_SEGUNDO;
export const LARGURA_DO_CORTE = 1080;
export const ALTURA_DO_CORTE = 1920;
// A busca do FFmpeg é imprecisa em alguns formatos: a leitura começa antes, e o filtro acerta o instante.
export const FOLGA_DA_BUSCA_S = 5;

export type Intervalo = { de: number; ate: number };

// Em quadros de 30/s, contados do zero do original; `ate` fica fora do trecho.
export type Trecho = { de: number; ate: number };

export type PalavraDoCorte = Intervalo & { texto: string; pessoa: number | null };

// As cores são `#RRGGBB`; posições e tamanhos valem em 1080x1920.
export type EstiloDoCorte = {
  fonte: string;
  arquivo_da_fonte: string;
  cor_do_contorno: string;
  cores_das_pessoas: string[];
  titulo: { y: number; tamanho: number; cores: string[]; contorno: number; sombra: number };
  legenda: {
    y: number;
    tamanho: number;
    cor: string;
    destaque: string;
    escala_do_destaque: number;
    contorno: number;
    sombra: number;
  };
};

export type CodigoDoCorte =
  | 'palavras_invalidas'
  | 'sem_palavras'
  | 'sem_imagem'
  | 'video_hdr'
  | 'trecho_invalido'
  | 'titulo_longo'
  | 'mascara_invalida'
  | 'ffmpeg_parado';

// Falha de `lerOrigem` no original: a correção precisa do caminho dele.
export class FalhaDoOriginal extends Error {
  readonly falha: FalhaDeExtracao;
  readonly arquivo: string;

  constructor(falha: FalhaDeExtracao, arquivo: string) {
    super(falha.message);
    this.falha = falha;
    this.arquivo = arquivo;
  }
}

export class FalhaDeCorte extends Error {
  readonly codigo: CodigoDoCorte;

  constructor(codigo: CodigoDoCorte, motivo: string) {
    super(motivo);
    this.codigo = codigo;
  }
}
