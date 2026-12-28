// Apoio dos testes da T14: índice, arquivos e projetos em raiz isolada, pela CLI.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ARQ_INDICE_ASSETS, DIR_ASSETS, DIR_PROJETOS } from '../engine/caminhos.ts';
import { ambienteDoFilho } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export { ARQ_INDICE_ASSETS, DIR_ASSETS, DIR_PROJETOS, PASTA_DADOS_TESTE };
export const REPOSITORIO = path.resolve(import.meta.dirname, '..');

export type Item = {
  id: string; hash_sha1: string; tipo: 'imagem' | 'musica'; caminho_relativo: string;
  origem: string; licenca: string; tags: string[]; adicionado_em: string;
  ficha?: Record<string, unknown>;
};

function novoItem(tipo: 'imagem' | 'musica', nome: string, extras: Partial<Item>): Item {
  const relativo = `assets/${tipo === 'imagem' ? 'imagens' : 'musicas'}/${nome}`;
  return {
    id: `id_${path.parse(nome).name}`, hash_sha1: path.parse(nome).name, tipo,
    caminho_relativo: relativo, origem: 'https://exemplo.invalid/obra', licenca: 'CC0',
    tags: [], adicionado_em: '2026-01-01T00:00:00.000Z', ...extras,
  };
}

/** Grava uma imagem 64x48 e devolve o item do índice. */
export function imagem(nome: string, extras: Partial<Item> = {}): Item {
  const item = novoItem('imagem', `${nome}.png`, extras);
  const arquivo = path.join(PASTA_DADOS_TESTE, item.caminho_relativo);
  mkdirSync(path.dirname(arquivo), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'color=red:s=64x48', '-frames:v', '1', arquivo]);
  return item;
}

/** Grava um tom de 3 s e devolve o item do índice. */
export function musica(nome: string, extras: Partial<Item> = {}): Item {
  const item = novoItem('musica', `${nome}.wav`, extras);
  const arquivo = path.join(PASTA_DADOS_TESTE, item.caminho_relativo);
  mkdirSync(path.dirname(arquivo), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '3', '-ac', '2', arquivo]);
  return item;
}

export function gravarIndice(itens: Item[]): void {
  writeFileSync(ARQ_INDICE_ASSETS, JSON.stringify({ versao: 1, itens }, null, 2) + '\n', 'utf-8');
}

export const textoDoIndice = (): string => readFileSync(ARQ_INDICE_ASSETS, 'utf-8');
export const itensDoIndice = (): Item[] => (JSON.parse(textoDoIndice()) as { itens: Item[] }).itens;
export const fichaDe = (id: string): Record<string, unknown> => itensDoIndice().find((i) => i.id === id)?.ficha ?? {};

export const arquivosDoAcervo = (): string[] =>
  (readdirSync(DIR_ASSETS, { recursive: true }) as string[]).map((a) => a.replace(/\\/g, '/')).sort();

export function cli(...args: string[]): { status: number | null; saida: string } {
  const r = spawnSync(process.execPath, ['cabine/cli.ts', ...args], {
    cwd: REPOSITORIO, env: ambienteDoFilho(), encoding: 'utf-8', timeout: 60_000,
  });
  return { status: r.status, saida: r.stdout + r.stderr };
}

export function acervo(...args: string[]): string {
  const r = cli('acervo', ...args);
  assert.equal(r.status, 0, r.saida);
  return r.saida;
}

/** A única linha da saída que cita o arquivo do item. */
export function linhaDe(saida: string, item: Item): string {
  const linhas = saida.split(/\r?\n/).filter((l) => l.replace(/\\/g, '/').includes(item.caminho_relativo));
  assert.equal(linhas.length, 1, `esperada 1 linha para ${item.caminho_relativo}:\n${saida}`);
  return linhas[0];
}

export function usosDe(saida: string, item: Item): number {
  const linha = linhaDe(saida, item);
  if (/sem uso/i.test(linha)) return 0;
  const achado = /usos?\s*[:=]?\s*(\d+)/i.exec(linha) ?? /(\d+)\s*usos?\b/i.exec(linha);
  assert.ok(achado, `a linha não mostra os usos: ${linha}`);
  return Number(achado[1]);
}

export type Video = { titulo: string; cenas: string[]; musica?: Item };

export const cenaComImagem = (id: string, item: Item, entrada?: string): string =>
  `== ${id} ensaio_imagem | 2s | imagem="${item.caminho_relativo}"${entrada ? ` entrada=${entrada}` : ''}`;

export const cenaDeFrase = (id: string, entrada: string): string =>
  `== ${id} ensaio_frase | 2s | texto="Uma ideia" entrada=${entrada}`;

export function textoDoVideo(v: Video): string {
  const faixa = v.musica ? `musica: arquivo="${v.musica.caminho_relativo}"` : 'musica: nenhuma';
  return [`titulo: ${v.titulo}`, 'perfil: ensaio_escuro', 'fps: 12', faixa, ...v.cenas, ''].join('\n');
}

export function arquivoDeRoteiro(texto: string): string {
  const arquivo = path.join(PASTA_DADOS_TESTE, 'roteiro_de_teste.txt');
  writeFileSync(arquivo, texto, 'utf-8');
  return arquivo;
}

export type Criado = { saida: string; pasta: string; id: string; roteiro: string };

/** Cria pela CLI e fixa a data do projeto: `dia` maior é mais recente. */
export function criarVideo(v: Video, dia: number, perfil = 'ensaio_escuro'): Criado {
  const texto = textoDoVideo(v).replace('perfil: ensaio_escuro', `perfil: ${perfil}`);
  const r = cli('criar', `--perfil=${perfil}`, `--roteiro=${arquivoDeRoteiro(texto)}`, '--sem-voz', '--sem-input');
  assert.equal(r.status, 0, r.saida);
  const relativa = /Pasta\s*:\s*(.+)/.exec(r.saida)?.[1].trim();
  assert.ok(relativa, r.saida);
  const pasta = path.join(PASTA_DADOS_TESTE, relativa);
  const arquivo = path.join(pasta, 'manifesto.json');
  const manifesto = JSON.parse(readFileSync(arquivo, 'utf-8')) as Record<string, unknown>;
  manifesto.criado_em = manifesto.atualizado_em = `2026-01-${String(dia).padStart(2, '0')}T00:00:00.000Z`;
  writeFileSync(arquivo, JSON.stringify(manifesto, null, 2), 'utf-8');
  return { saida: r.saida, pasta, id: path.basename(pasta), roteiro: path.join(pasta, 'roteiro.txt') };
}

export const apagarProjetos = (): void => {
  rmSync(DIR_PROJETOS, { recursive: true, force: true });
  mkdirSync(DIR_PROJETOS, { recursive: true });
};
