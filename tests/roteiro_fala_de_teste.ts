// Apoio dos testes da T32: a CLI num processo filho, com a pasta de dados isolada como pasta atual.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export { PASTA_DADOS_TESTE };
export const MATERIAL_PADRAO = path.join(PASTA_DADOS_TESTE, 'material', 'transcricao.txt');
const CLI = path.resolve(import.meta.dirname, '..', 'cabine', 'cli.ts');

export type Saida = { status: number; texto: string };

// Máquina lenta passa de 90 s. Quando o prazo acaba, a falha é do teste, nunca uma saída do produto.
const PRAZO_DO_COMANDO_S = 300;

export function rodar(args: string[], comDubles = false): Promise<Saida> {
  const dubles = ['idiomas_processos_duble.ts', 'remotion_duble.ts']
    .flatMap((nome) => ['--import', pathToFileURL(path.join(import.meta.dirname, nome)).href]);
  const env = ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE, HS_CODIFICADOR: 'cpu' });
  return new Promise((pronto, falhar) => {
    execFile(process.execPath, [...(comDubles ? dubles : []), CLI, ...args],
      { cwd: PASTA_DADOS_TESTE, env, encoding: 'utf-8', timeout: PRAZO_DO_COMANDO_S * 1000 },
      (erro, stdout, stderr) => {
        if (erro?.killed) {
          return falhar(new Error(`o comando passou de ${PRAZO_DO_COMANDO_S} s: cli ${args.join(' ')}`));
        }
        pronto({ status: erro ? Number(erro.code ?? 1) : 0, texto: `${stdout}\n${stderr}` });
      });
  });
}

export function gravar(arquivo: string, texto: string): string {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, texto, 'utf-8');
  return arquivo;
}

export const gravarMaterial = (texto: string): string => gravar(MATERIAL_PADRAO, texto);
export const apagarMaterial = (): void => rmSync(path.dirname(MATERIAL_PADRAO), { recursive: true, force: true });

export const IDS = ['cena_um', 'cena_dois'];

/** Uma cena por fala. */
export function montarRoteiro(falas: string[], cabecalho: string[] = []): string {
  const cenas = falas.flatMap((fala, i) => [`== ${IDS[i]} ensaio_frase | 2s | texto="Ideia"`, fala]);
  return ['titulo: Fala', 'perfil: ensaio_escuro', 'formato: 16:9', 'fps: 12', 'musica: nenhuma',
    ...cabecalho, ...cenas, ''].join('\n');
}

let casos = 0;

export function gravarCaso(falas: string[], transcricao: string, cabecalho: string[] = []) {
  const pasta = path.join(PASTA_DADOS_TESTE, 'casos', `caso_${++casos}`);
  return {
    roteiro: gravar(path.join(pasta, 'roteiro.txt'), montarRoteiro(falas, cabecalho)),
    transcricao: gravar(path.join(pasta, 'fala.txt'), transcricao),
  };
}

export const linhas = (texto: string): string[] => texto.split(/\r?\n/).filter((l) => l.trim());
export const semAcento = (texto: string): string => texto.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();

/** Valida sem e com a transcrição. `novas` são as linhas que só existem por causa da comparação. */
export async function validar(transcricao: string, falas: string | string[], cabecalho: string[] = []) {
  const caso = gravarCaso([falas].flat(), transcricao, cabecalho);
  const sem = await rodar(['roteiro', 'validar', caso.roteiro]);
  assert.equal(sem.status, 0, `o roteiro do teste precisa ser válido sem transcrição:\n${sem.texto}`);
  const com = await rodar(['roteiro', 'validar', caso.roteiro, `--transcricao=${caso.transcricao}`]);
  const antes = new Set(linhas(sem.texto));
  return { ...com, novas: linhas(com.texto).filter((l) => !antes.has(l)), roteiro: caso.roteiro };
}

export const linhasDaCena = (novas: string[], id = 'cena_um'): string[] => novas.filter((l) => l.includes(id));

export async function conferirUmErro(transcricao: string, fala: string, palavra: string): Promise<void> {
  const r = await validar(transcricao, fala);
  assert.equal(r.status, 1, r.texto);
  const erros = linhasDaCena(r.novas);
  assert.equal(erros.length, 1, r.texto);
  assert.ok(semAcento(erros[0]).includes(semAcento(palavra)), r.texto);
}

export async function conferirSemApontamento(transcricao: string, fala: string | string[], cabecalho: string[] = []) {
  const r = await validar(transcricao, fala, cabecalho);
  assert.equal(r.status, 0, r.texto);
  assert.deepEqual(linhasDaCena(r.novas), [], r.texto);
  assert.deepEqual(r.novas.filter((l) => /aviso/i.test(l)), [], r.texto);
}

export async function conferirSoAviso(transcricao: string, fala: string, cabecalho: string[] = []) {
  const r = await validar(transcricao, fala, cabecalho);
  assert.equal(r.status, 0, r.texto);
  assert.ok(linhasDaCena(r.novas).length > 0, `sem aviso para a cena:\n${r.texto}`);
  assert.ok(linhasDaCena(r.novas).every((l) => /aviso/i.test(l)), r.texto);
}

export const lerTexto = (arquivo: string): string => readFileSync(arquivo, 'utf-8');

export async function criar(falas: string[], opcoes: string[] = []) {
  const { roteiro } = gravarCaso(falas, '');
  const r = await rodar(['criar', '--perfil=ensaio_escuro', `--roteiro=${roteiro}`, '--modo-voz=externo',
    '--sem-input', ...opcoes]);
  assert.equal(r.status, 0, r.texto);
  const id = /Projeto criado: (\S+)/.exec(r.texto)![1];
  const pasta = path.join(PASTA_DADOS_TESTE, /Pasta\s*: (.+)/.exec(r.texto)![1].trim());
  return { id, pasta, copia: path.join(pasta, 'originais', 'transcricao.txt') };
}

export const fonte = (nome: string, texto: string) => gravar(path.join(PASTA_DADOS_TESTE, 'fontes', `${nome}.txt`), texto);

/** A voz da pessoa é um apito: o alinhamento roda sem o modelo fonético. */
export async function anexarVoz(id: string): Promise<void> {
  const voz = path.join(PASTA_DADOS_TESTE, 'voz.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=440:sample_rate=48000', '-t', '4', voz]);
  const r = await rodar(['anexar-audio', id, voz]);
  assert.equal(r.status, 0, r.texto);
}
