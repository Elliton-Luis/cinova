// Os efeitos do `vivo_quadro`. Um efeito novo entra aqui, com uma linha.
import { txt } from '../../_base/leitura_de_params.ts';
import { agua } from './agua.ts';
import { chao_cai } from './chao_cai.ts';
import { constelacao } from './constelacao.ts';
import { derreter } from './derreter.ts';
import { engrenagem } from './engrenagem.ts';
import { esboco } from './esboco.ts';
import { fogo } from './fogo.ts';
import { gravura } from './gravura.ts';
import { lanterna } from './lanterna.ts';
import { multidao } from './multidao.ts';
import { ouro } from './ouro.ts';
import { poeira } from './poeira.ts';
import { quebra } from './quebra.ts';
import { restauro } from './restauro.ts';
import { tear } from './tear.ts';
import { tinta } from './tinta.ts';
import type { Efeito, Params } from './tipos.ts';

export const EFEITOS_DO_QUADRO: Efeito[] = [quebra, chao_cai, poeira, fogo, lanterna, engrenagem, esboco, multidao, ouro, restauro, gravura, constelacao, agua, tinta, derreter, tear];
export const NOMES_DE_EFEITO = ['nenhum', ...EFEITOS_DO_QUADRO.map((e) => e.nome)];

export function lerEfeito(params: Params): Efeito | null {
  const nome = txt(params, 'efeito').trim().toLowerCase();
  return EFEITOS_DO_QUADRO.find((e) => e.nome === nome) ?? null;
}

const atende = (efeito: Efeito, params: Params): boolean =>
  efeito.pede.every((r) => (r.vale ? r.vale(params) : Boolean(txt(params, r.parametro).trim())));

export function listarFaltasDoEfeito(params: Params): string[] {
  const efeito = lerEfeito(params);
  return (efeito?.pede ?? [])
    .filter((r) => !(r.vale ? r.vale(params) : txt(params, r.parametro).trim()))
    .map((r) => `efeito=${efeito!.nome} precisa de ${r.forma}.`);
}

/** Os que a cena já pode usar com o que ela tem. */
export const efeitosAoAlcance = (params: Params): string[] => EFEITOS_DO_QUADRO.filter((e) => atende(e, params)).map((e) => e.nome);
