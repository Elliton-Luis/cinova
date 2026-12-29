// Apoio dos testes da T15: a CLI num processo filho, sobre a raiz isolada, e a leitura da tabela do plano.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { mkdirSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

export { PASTA_DADOS_TESTE };
export const RAIZ_DO_REPOSITORIO = path.resolve(import.meta.dirname, '..');
export const duble = (nome: string): string => pathToFileURL(path.join(import.meta.dirname, nome)).href;

export type Saida = { status: number; stdout: string; stderr: string };
export type OpcoesDaCli = { raiz?: string; dubles?: string[]; env?: Record<string, string> };

// Máquina lenta passa de 90 s. Quando o prazo acaba, a falha é do teste, nunca uma saída do produto.
const PRAZO_DO_COMANDO_S = 300;

export function rodarCli(args: string[], o: OpcoesDaCli = {}): Promise<Saida> {
  const importes = (o.dubles ?? []).flatMap((d) => ['--import', duble(d)]);
  const cli = path.join(o.raiz ?? RAIZ_DO_REPOSITORIO, 'cabine/cli.ts');
  const env = ambienteDoFilho({ HS_RAIZ_DADOS: PASTA_DADOS_TESTE, HS_CODIFICADOR: 'cpu', ...o.env });
  return new Promise((pronto, falhar) => {
    execFile(process.execPath, [...importes, cli, ...args], { env, encoding: 'utf-8', timeout: PRAZO_DO_COMANDO_S * 1000 },
      (erro, stdout, stderr) => {
        if (erro?.killed) {
          return falhar(new Error(`o comando passou de ${PRAZO_DO_COMANDO_S} s: cli ${args.join(' ')}`));
        }
        pronto({ status: erro ? Number(erro.code ?? 1) : 0, stdout, stderr });
      });
  });
}

export async function cli(args: string[], o: OpcoesDaCli = {}): Promise<string> {
  const r = await rodarCli(args, o);
  assert.equal(r.status, 0, `${args.join(' ')}\n${r.stderr}\n${r.stdout}`);
  return r.stdout;
}

export function gravarRoteiro(pasta: string, cenas: string[], cabecalho: string[] = [], perfil = 'ensaio_escuro'): string {
  const arquivo = path.join(PASTA_DADOS_TESTE, pasta, 'roteiro.txt');
  mkdirSync(path.dirname(arquivo), { recursive: true });
  const linhas = [`titulo: Plano ${pasta}`, `perfil: ${perfil}`, 'formato: 16:9', 'fps: 12', 'musica: nenhuma',
    ...cabecalho, ...cenas, ''];
  writeFileSync(arquivo, linhas.join('\n'), 'utf-8');
  return arquivo;
}

export type Projeto = { id: string; pasta: string };

export async function criarProjeto(roteiro: string, modoVoz = 'sem_voz', o: OpcoesDaCli = {}): Promise<Projeto> {
  const perfil = /^perfil: (.+)$/m.exec(readFileSync(roteiro, 'utf-8'))![1];
  const saida = await cli(['criar', `--perfil=${perfil}`, `--roteiro=${roteiro}`, `--modo-voz=${modoVoz}`, '--sem-input'], o);
  const id = /Projeto criado: (\S+)/.exec(saida)![1];
  return { id, pasta: path.join(PASTA_DADOS_TESTE, /Pasta\s*: (.+)/.exec(saida)![1].trim()) };
}

/** Caminho, tamanho e hora de cada arquivo e pasta: qualquer gravação muda o retrato. */
export function retratar(pasta: string): string[] {
  return (readdirSync(pasta, { recursive: true }) as string[]).sort().map((nome) => {
    const s = statSync(path.join(pasta, nome));
    return s.isDirectory() ? `${nome}/` : `${nome} ${s.size} ${s.mtimeMs}`;
  });
}

/** A linha da tabela de uma cena: a primeira que tem o id dela. */
export function linhaDaCena(saida: string, id: string): string {
  const linha = saida.split(/\r?\n/).find((l) => l.includes(id));
  assert.ok(linha, `a tabela não tem a cena ${id}:\n${saida}`);
  return linha;
}

/** Os tempos de um trecho, em segundos: aceita "1:05", "65 s", "65,0s" ou o número puro. */
export function lerTempos(trecho: string): number[] {
  return [...trecho.matchAll(/(\d+):(\d{2}(?:[.,]\d+)?)|(\d+(?:[.,]\d+)?)/g)]
    .map((m) => (m[3] ? Number(m[3].replace(',', '.')) : Number(m[1]) * 60 + Number(m[2].replace(',', '.'))));
}

export const inicioNaTabela = (saida: string, id: string): number => {
  const [tempo] = lerTempos(linhaDaCena(saida, id).split(id)[0]);
  assert.ok(tempo !== undefined, `sem tempo antes da cena ${id}:\n${saida}`);
  return tempo;
};

export function conferirDuracaoTotal(saida: string, segundos: number): void {
  const linhas = saida.split(/\r?\n/).filter((l) => /dura[çc][aã]o|total/i.test(l));
  assert.ok(linhas.some((l) => lerTempos(l).some((t) => Math.abs(t - segundos) < 0.6)),
    `sem a duração total de ${segundos} s:\n${saida}`);
}
