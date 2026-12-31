// Leitura dos parâmetros das cenas da obra, sem React: o catálogo e os componentes usam.
import { txt } from '../../../_base/leitura_de_params.ts';

export type Params = Record<string, unknown>;
export const OBRAS = ['casa', 'predio', 'rua'] as const;
export type Obra = (typeof OBRAS)[number];

export const TOTAL_DE_ETAPAS = 4;
const MAXIMO_DE_ITENS = 3;

export const lerObra = (p: Params): Obra => {
  const nome = txt(p, 'obra', 'casa').trim().toLowerCase().replace('é', 'e');
  return (OBRAS as readonly string[]).includes(nome) ? (nome as Obra) : 'casa';
};

// Fora da faixa, vale o número mais próximo.
export const lerNumero = (p: Params): number => {
  const n = Math.round(Number(txt(p, 'numero', '1')));
  return Number.isFinite(n) ? Math.min(TOTAL_DE_ETAPAS, Math.max(1, n)) : 1;
};

const separar = (p: Params, chave: string): string[] =>
  txt(p, chave).split(';').map((item) => item.trim()).filter(Boolean).slice(0, MAXIMO_DE_ITENS);

export const lerRotulos = (p: Params): string[] => separar(p, 'rotulos');

export const lerItens = (p: Params): { valor: string; rotulo: string }[] =>
  separar(p, 'itens').map((item) => {
    const [valor, ...resto] = item.split('|');
    return { valor: valor.trim(), rotulo: resto.join('|').trim() };
  });
