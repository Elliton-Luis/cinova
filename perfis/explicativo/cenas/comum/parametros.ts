// Leitura dos parâmetros das cenas do explicativo, sem React: o catálogo e os componentes usam.
import { txt } from '../../../_base/leitura_de_params.ts';

export type Params = Record<string, unknown>;

export const NOMES_DE_DESENHO = ['pessoa', 'celular', 'documento', 'loja', 'predio', 'caminhao', 'dinheiro', 'calendario', 'ferramenta', 'caixa', 'consulta', 'mensagem', 'escudo', 'grafico'] as const;
export type NomeDoDesenho = (typeof NOMES_DE_DESENHO)[number];

export const MAXIMO_DE_ESTACOES = 5;

const TEMAS_DO_DESENHO = ['entrega', 'saude', 'servico', 'documento'] as const;
export type TemaDoDesenho = (typeof TEMAS_DO_DESENHO)[number];

// O que o pacote, o celular e a pessoa carregam. Sem o parâmetro, entrega; desconhecido, serviço.
export const lerTemaDoDesenho = (p: Params): TemaDoDesenho => {
  const nome = txt(p, 'tema_do_desenho').trim().toLowerCase();
  if (!nome) return 'entrega';
  return (TEMAS_DO_DESENHO as readonly string[]).includes(nome) ? (nome as TemaDoDesenho) : 'servico';
};

export const lerDesenho = (valor: string): NomeDoDesenho => {
  const nome = valor.trim().toLowerCase();
  return (NOMES_DE_DESENHO as readonly string[]).includes(nome) ? (nome as NomeDoDesenho) : 'caixa';
};

const separar = (p: Params, chave: string): string[] =>
  txt(p, chave).split(';').map((item) => item.trim()).filter(Boolean).slice(0, MAXIMO_DE_ESTACOES);

export const lerDesenhos = (p: Params): NomeDoDesenho[] => {
  const nomes = separar(p, 'desenhos').map(lerDesenho);
  return nomes.length ? nomes : ['caixa'];
};

export const lerRotulos = (p: Params): string[] => separar(p, 'rotulos');

// Fora da faixa, vale o número mais próximo.
export const lerNumeroDaEtapa = (p: Params, total: number): number => {
  const n = Math.round(Number(txt(p, 'numero', '1')));
  return Number.isFinite(n) ? Math.min(total, Math.max(1, n)) : 1;
};

export const estaAceso = (p: Params): boolean => txt(p, 'estado').trim().toLowerCase() === 'aceso';
