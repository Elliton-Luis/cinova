// Os logos do acervo: assets/logos/<id>.png, com os nomes que se falam em origens.json.
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS } from '../caminhos.ts';
import type { PerfilVideo, RoteiroParsed } from '../contratos.ts';
import { planejarSelos, type Logo, type PlanoDeSelos } from '../roteiro/selos.ts';

const EXTENSAO = '.png';
const pastaDosLogos = (): string => path.join(DIR_ASSETS, 'logos');

export function listarIdsDeLogos(): string[] {
  if (!existsSync(pastaDosLogos())) return [];
  return readdirSync(pastaDosLogos())
    .filter((arquivo) => arquivo.endsWith(EXTENSAO))
    .map((arquivo) => arquivo.slice(0, -EXTENSAO.length))
    .sort();
}

type Origem = { nomes?: string[]; ambiguo?: boolean };

export function lerLogos(): Logo[] {
  const arquivo = path.join(pastaDosLogos(), 'origens.json');
  if (!existsSync(arquivo)) return [];
  const origens = JSON.parse(readFileSync(arquivo, 'utf-8')) as Record<string, Origem>;
  const presentes = new Set(listarIdsDeLogos());
  return Object.entries(origens)
    .filter(([id]) => presentes.has(id))
    .map(([id, o]) => ({ id, nomes: o.nomes ?? [id.replaceAll('_', ' ')], ambiguo: o.ambiguo === true }));
}

export const usaLogoAutomatico = (roteiro: RoteiroParsed, perfil: PerfilVideo): boolean =>
  Boolean(perfil.selos?.logo_automatico) && !roteiro.sem_logos;

export function planejarSelosDoRoteiro(roteiro: RoteiroParsed, perfil: PerfilVideo): PlanoDeSelos {
  return planejarSelos(roteiro.cenas, usaLogoAutomatico(roteiro, perfil) ? lerLogos() : []);
}
