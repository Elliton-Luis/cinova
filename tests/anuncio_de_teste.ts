// T42: o roteiro do anúncio e a linha do tempo de cada um. Não abre navegador.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

export const REPOSITORIO = path.resolve(import.meta.dirname, '..');
export const PERFIL = 'anuncio_venda';
export const ANUNCIOS = ['cinova'] as const;
export const FORMATOS = [['9x16', '9:16'], ['16x9', '16:9']] as const;

export const lerAnuncio = (nome: string, formato: string): string =>
  readFileSync(path.join(REPOSITORIO, 'exemplos', 'anuncios', `${nome}_${formato}.txt`), 'utf-8');

/** Um roteiro do perfil com as cenas dadas. */
export const roteiroDeAnuncio = (cenas: string, formato = '9:16'): string =>
  `titulo: Anuncio de teste\nperfil: ${PERFIL}\nformato: ${formato}\n${cenas}\n`;

/** Linha do tempo sem voz; o nome do som fica no lugar do arquivo. */
export function linhaSemVoz(texto: string, perfil: string): TimelineProjeto {
  return montarTimelineProjeto(interpretarRoteiro(texto), carregarPerfil(perfil), { modo: 'sem_voz' }, (som) => som);
}

export const linhaDoAnuncio = (texto: string): TimelineProjeto => linhaSemVoz(texto, PERFIL);

/** Sem espaços, sem a marca de quebra " / " e sem caixa: a cena pode ter um elemento por palavra. */
export const normalizar = (texto: string): string => texto.replaceAll(' / ', '').replace(/\s+/g, '').toLowerCase();

const lista = (valor: unknown): string[] => String(valor ?? '').split(';').filter(Boolean);

/** Os textos que a cena tem de mostrar quando está assentada. */
export function textosEsperados(tipo: string, p: Record<string, unknown>): string[] {
  const porTipo: Record<string, unknown[]> = {
    venda_gancho: [p.texto],
    venda_feed: [p.texto, p.parada],
    venda_conversa: [...lista(p.mensagens), p.texto],
    venda_oferta: [p.marca, p.chamada, p.apoio, p.contato, p.aviso],
  };
  assert.ok(porTipo[tipo], `cena desconhecida: ${tipo}`);
  return porTipo[tipo].filter((v) => v !== undefined).map(String);
}
