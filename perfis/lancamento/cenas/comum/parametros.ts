// Leitura dos parâmetros das cenas do lançamento, sem React: o catálogo e os componentes usam.
import { txt } from '../../../_base/leitura_de_params.ts';

export type Params = Record<string, unknown>;
export type Item = { hora: string; texto: string; detalhe: string };

export const MAXIMO_DE_ITENS = 5;

// "09:00 Ana|Corte": o horário do começo vira coluna própria.
export function lerItem(bruto: string): Item {
  const [antes, ...resto] = bruto.split('|');
  const detalhe = resto.join('|').trim();
  const comHora = /^(\d{1,2}(?:[:h]\d{2}|h))\s+(.+)$/.exec(antes.trim());
  return comHora ? { hora: comHora[1], texto: comHora[2], detalhe } : { hora: '', texto: antes.trim(), detalhe };
}

export const lerItens = (p: Params, chave = 'itens'): Item[] =>
  txt(p, chave).split(';').map((i) => i.trim()).filter(Boolean).slice(0, MAXIMO_DE_ITENS).map(lerItem);

// Sem " / ", a frase é partida ao meio por palavras.
export function lerBlocos(p: Params): [string, string] {
  const texto = txt(p, 'texto').trim();
  const partes = texto.split(/\s+\/\s+/);
  if (partes.length > 1) return [partes[0], partes.slice(1).join(' ')];
  const palavras = texto.split(/\s+/);
  const meio = Math.ceil(palavras.length / 2);
  return [palavras.slice(0, meio).join(' '), palavras.slice(meio).join(' ')];
}

export type Faixa = { tipo: 'semana' } | { tipo: 'nenhum' } | { tipo: 'abas'; abas: string[] };

export const MAXIMO_DE_ABAS = 4;
const MINIMO_DE_ABAS = 2;

// `topo`: os dias da semana (padrão), as abas do produto do cliente ou nada.
export function lerTopo(p: Params): Faixa {
  const valor = txt(p, 'topo').trim();
  const nome = valor.toLowerCase();
  if (nome === 'nenhum') return { tipo: 'nenhum' };
  const abas = valor.split(';').map((a) => a.trim()).filter(Boolean).slice(0, MAXIMO_DE_ABAS);
  return abas.length < MINIMO_DE_ABAS || nome === 'semana' ? { tipo: 'semana' } : { tipo: 'abas', abas };
}
