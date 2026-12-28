// Apoio dos testes da T26: logos de mentira no acervo isolado, roteiro com `@ selo` e timeline com fala alinhada.
import { PASTA_DADOS_TESTE, FPS, ensaio, ffmpeg } from './ensaio_som_de_teste.ts';
import { copyFileSync, mkdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { AlinhamentoCenaUnico } from '../engine/audio/adaptadores_voz.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { PerfilVideo, RoteiroParsed, TimelineProjeto } from '../engine/contratos.ts';
import { hashSegmentoCena } from '../engine/render/hash_segmento.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

export { PASTA_DADOS_TESTE, FPS, ensaio, ffmpeg };

const EMPRESAS: Record<string, { nomes?: string[]; ambiguo?: true }> = {
  netflix: {}, spotify: {}, nubank: {}, ifood: {}, uber: {}, google: {}, apple: {}, casas_bahia: {}, itau: {},
  vale: { ambiguo: true }, azul: { ambiguo: true }, mercado_livre: { nomes: ['meli'] },
  netflix_um: {}, netflix_dois: {}, netflix_tres: {}, netflix_quatro: {},
};

export const noAcervo = (...partes: string[]): string => path.join(PASTA_DADOS_TESTE, ...partes);
export const PASTA_LOGOS = noAcervo('assets', 'logos');

export function gravarCor(arquivo: string, cor: string, tamanho = '400x400'): void {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', `color=${cor}:s=${tamanho}`, '-frames:v', '1', arquivo]);
}

mkdirSync(PASTA_LOGOS, { recursive: true });
gravarCor(path.join(PASTA_LOGOS, 'netflix.png'), '0x00FFFF', '256x256');
for (const nome of Object.keys(EMPRESAS).filter((n) => n !== 'netflix')) {
  copyFileSync(path.join(PASTA_LOGOS, 'netflix.png'), path.join(PASTA_LOGOS, `${nome}.png`));
}
writeFileSync(path.join(PASTA_LOGOS, 'origens.json'), JSON.stringify(Object.fromEntries(
  Object.entries(EMPRESAS).map(([nome, extra]) => [nome, { origem: 'teste', colecao: 'teste', ...extra }]),
)));
gravarCor(noAcervo('originais', 'selos', 'print.png'), '0xFF00FF', '800x500');

export const PRINT = 'originais/selos/print.png';
export const print = (quando: string, extra = ''): string => `imagem="${PRINT}" quando="${quando}" ${extra}`.trim();
export const logo = (nome: string, quando: string, extra = ''): string => `logo=${nome} quando="${quando}" ${extra}`.trim();

export type CenaDeSelo = {
  id?: string;
  tipo?: string;
  params?: string;
  segundos?: number;
  selos?: string[]; // linhas `@ selo`, sem o `@ selo`
  sons?: string[]; // linhas `~`, sem o `~`
  falas?: [string, number][]; // palavra e segundo desde o começo da cena
};

/** `fala('a netflix caiu')`: uma palavra a cada 0,5 s, a primeira em 1 s. */
export const fala = (frase: string, comeco = 1): [string, number][] =>
  frase.split(' ').map((p, i): [string, number] => [p, comeco + i * 0.5]);

export function roteiroDe(cenas: CenaDeSelo[], cabecalho: string[] = [], formato = '16:9'): string {
  const blocos = cenas.map((c, i) => [
    `== ${c.id ?? `c${i}`} ${c.tipo ?? 'ensaio_frase'} | corte ${c.segundos ?? 10}s | ${c.params ?? 'texto="Ideia"'}`,
    ...(c.selos ?? []).map((s) => `@ selo ${s}`),
    ...(c.sons ?? []).map((s) => `~ ${s}`),
    ...(c.falas?.length ? [c.falas.map(([p]) => p).join(' ')] : []),
  ].join('\n'));
  return ['titulo: Selos', 'perfil: ensaio_escuro', `formato: ${formato}`, `fps: ${FPS}`, 'musica: nenhuma',
    ...cabecalho, ...blocos, ''].join('\n');
}

export type Opcoes = { cabecalho?: string[]; perfil?: PerfilVideo; formato?: string };

/** Timeline com áudio externo já alinhado: cada palavra no segundo pedido. */
export function montar(cenas: CenaDeSelo[], o: Opcoes = {}): TimelineProjeto {
  const roteiro = interpretarRoteiro(roteiroDe(cenas, o.cabecalho, o.formato));
  let inicio = 0;
  const alinhadas: AlinhamentoCenaUnico[] = cenas.map((c, i) => {
    const de = inicio;
    inicio += c.segundos ?? 10;
    const palavras = (c.falas ?? []).map(([, t]): [number, number] => [de + t, de + t + 0.2]);
    return { id: c.id ?? `c${i}`, inicio_s: de, fim_s: inicio, fala_inicio_s: de, fala_fim_s: inicio, palavras };
  });
  const audio = { modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: inicio, metodo: 'teste', cenas: alinhadas };
  return montarTimelineProjeto(roteiro, o.perfil ?? ensaio(), audio, (nome) => nome);
}

export const sons = (cenas: CenaDeSelo[], o: Opcoes = {}) =>
  [...montar(cenas, o).sons].sort((a, b) => a.inicio - b.inicio);

/** Os quadros em que um selo de carta bate: um por logo que entrou. */
export const carimbos = (cenas: CenaDeSelo[], o: Opcoes = {}): number[] =>
  sons(cenas, o).filter((s) => s.arquivo === 'carimbo_borracha').map((s) => s.inicio);

/** O som sai na palavra, ou dentro da entrada de até 6 quadros. */
export const naPalavra = (quadros: number[], segundos: number[]): boolean =>
  quadros.length === segundos.length && quadros.every((q, i) => q >= segundos[i] * FPS && q <= segundos[i] * FPS + 6);

export function validar(cenas: CenaDeSelo[], o: Opcoes = {}): { erros: string[]; avisos: string[] } {
  try {
    const roteiro: RoteiroParsed = interpretarRoteiro(roteiroDe(cenas, o.cabecalho, o.formato));
    return validarRoteiroContraPerfil(roteiro, o.perfil ?? ensaio(), 'externo', undefined, PASTA_DADOS_TESTE);
  } catch (e) {
    return { erros: [(e as Error).message], avisos: [] };
  }
}

export const hashes = (tl: TimelineProjeto): string[] =>
  tl.cenas.map((c) => hashSegmentoCena(tl, c, 1, 'base', PASTA_DADOS_TESTE));
