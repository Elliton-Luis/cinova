// A única porta de leitura da pasta de uma live: som, transcrição e corte usam esta.
import { existsSync, lstatSync, readFileSync, realpathSync, statSync } from 'node:fs';
import path from 'node:path';
import { DIR_LIVES, RAIZ_DADOS } from '../caminhos.ts';
import { FalhaDaLive } from './falha_da_live.ts';

export const VERSAO_DA_FICHA = 1;
export const NOME_DA_FICHA = 'live.json';
export const FORMATO_DA_MARCA = /^[a-z0-9_]+$/;
const FORMATO_DO_ID = /^[0-9a-f]{12}$/;

export type FichaDaLive = {
  versao: number;
  id: string;
  original: string; // só o nome: a pasta pode mudar de lugar e de computador
  nome_de_origem: string;
  dono: string | null;
  marca: string | null;
  tamanho_bytes: number;
  duracao_s: number;
  largura: number | null;
  altura: number | null;
  fps: number | null;
};

export type Live = { pasta: string; nome: string; ficha: FichaDaLive };

const ehNomeSimples = (nome: unknown): boolean =>
  typeof nome === 'string' && nome !== '' && nome !== '.' && !/[/\\]|\.\./.test(nome);

function fichaValida(ficha: Partial<FichaDaLive> | null | undefined): ficha is FichaDaLive {
  if (!ficha || ficha.versao !== VERSAO_DA_FICHA) return false;
  const marcaValida = ficha.marca === null || (typeof ficha.marca === 'string' && FORMATO_DA_MARCA.test(ficha.marca));
  const idValido = typeof ficha.id === 'string' && FORMATO_DO_ID.test(ficha.id);
  const medidasValidas = Number.isFinite(ficha.tamanho_bytes) && Number.isFinite(ficha.duracao_s);
  return idValido && marcaValida && ehNomeSimples(ficha.original) && medidasValidas;
}

// O conteúdo do `live.json`, ainda sem conferir os campos.
export function lerFichaBruta(pasta: string): Partial<FichaDaLive> | null | undefined {
  try {
    return JSON.parse(readFileSync(path.join(pasta, NOME_DA_FICHA), 'utf-8')) as Partial<FichaDaLive> | null;
  } catch {
    return undefined;
  }
}

export function lerFicha(pasta: string): FichaDaLive | undefined {
  const ficha = lerFichaBruta(pasta);
  return fichaValida(ficha) ? ficha : undefined;
}

// O destino real precisa ser filho direto de `lives/`: um atalho ou `..` não leva para fora.
function localizarPasta(referencia: string): string | undefined {
  const soNome = !/[/\\]/.test(referencia);
  const candidatos = soNome
    ? [path.join(DIR_LIVES, referencia)]
    : [path.resolve(referencia), path.resolve(RAIZ_DADOS, referencia)];
  const achada = candidatos.find((candidato) => existsSync(candidato) && statSync(candidato).isDirectory());
  if (!achada || !existsSync(DIR_LIVES)) return undefined;
  const real = realpathSync.native(achada);
  return path.relative(realpathSync.native(DIR_LIVES), path.dirname(real)) === '' ? real : undefined;
}

// `referencia` é o nome de uma pasta em `lives/` ou o caminho dela.
export function lerLive(referencia: string): Live {
  const pasta = localizarPasta(referencia);
  if (!pasta) throw new FalhaDaLive('live_invalida', `"${referencia}" não é uma pasta de lives/.`);
  const ficha = lerFicha(pasta);
  if (!ficha) throw new FalhaDaLive('live_invalida', `A pasta não tem um ${NOME_DA_FICHA} que valha.`);
  return { pasta, nome: path.basename(pasta), ficha };
}

export function temOriginal({ pasta, ficha }: Pick<Live, 'pasta' | 'ficha'>): boolean {
  const estado = lstatSync(path.join(pasta, ficha.original), { throwIfNoEntry: false });
  return Boolean(estado?.isFile()) && estado!.size === ficha.tamanho_bytes;
}

export function exigirOriginal(live: Live): string {
  if (!temOriginal(live)) throw new FalhaDaLive('original_sumiu', 'O vídeo original da live sumiu ou mudou.');
  return path.join(live.pasta, live.ficha.original);
}

export type ArquivoDaLive = { live: Live; caminho: string; nome: string };

// Devolve undefined quando o arquivo não é `lives/<pasta>/<subpasta>/<nome no padrão>`.
export function reconhecerArquivoDaLive(caminho: string, subpasta: string, padrao: RegExp): ArquivoDaLive | undefined {
  if (!existsSync(DIR_LIVES) || !existsSync(caminho)) return undefined;
  const real = realpathSync.native(caminho);
  const partes = path.relative(realpathSync.native(DIR_LIVES), real).split(path.sep);
  const [pasta, meio, nome] = partes;
  const dentro = partes.length === 3 && pasta !== '..' && meio === subpasta && padrao.test(nome!);
  return dentro ? { live: lerLive(path.join(DIR_LIVES, pasta!)), caminho: real, nome: nome! } : undefined;
}
