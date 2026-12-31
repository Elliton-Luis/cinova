// Mudar a forma de transcrever muda a versão: a chave muda e o áudio é enviado de novo.
export const VERSAO_DA_TRANSCRICAO = 1;

export type Palavra = { texto: string; de: number; ate: number; pessoa: number | null; confianca: number };

export type Riso = { de: number; ate: number };

export type Transcricao = {
  versao: number;
  idioma: string;
  duracao_s: number;
  palavras: Palavra[];
  risos: Riso[];
};
