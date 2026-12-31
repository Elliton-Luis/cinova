export type TipoDeParametro = 'arquivo' | 'numero' | 'inteiro' | 'opcao' | 'texto' | 'sim_nao';

export type ValorDeParametro = string | number | boolean;

export type Parametro = {
  nome: string;
  tipo: TipoDeParametro;
  descricao: string;
  obrigatorio?: boolean;
  padrao?: ValorDeParametro;
  minimo?: number;
  maximo?: number;
  opcoes?: string[];
};

export type Entrada = Record<string, ValorDeParametro>;

export type Retorno = { resultado: object; avisos?: string[]; proximo?: string };

export type Contexto = { progresso: (porcento: number) => void };

export type Ferramenta = {
  nome: string;
  descricao: string;
  parametros: Parametro[];
  exemplo: string;
  gasta: boolean;
  executar: (entrada: Entrada, contexto: Contexto) => Retorno | Promise<Retorno>;
};

export type ErroDaFerramenta = { codigo: string; motivo: string; como_corrigir: string };

export type Resposta =
  | { ok: true; ferramenta: string; resultado: object; avisos: string[]; proximo: string }
  | { ok: false; ferramenta: string; erros: ErroDaFerramenta[] };

export type Saidas = {
  stdout: (texto: string) => void;
  stderr: (texto: string) => void;
  agora?: () => number;
};

export const SAIDA_CERTA = 0;
export const SAIDA_DE_FALHA = 1;
export const SAIDA_DE_ENTRADA_ERRADA = 2;
