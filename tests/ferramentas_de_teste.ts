// T54: a ferramenta de mentira. So existe nos testes.
import assert from 'node:assert/strict';
import { mkdtempSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import type { Ferramenta } from '../cabine/ferramentas/tipos.ts';

export const PASTA = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'cinova_ferramentas_')));
export const ARQUIVO = path.join(PASTA, 'fala.wav');
writeFileSync(ARQUIVO, 'x');
process.on('exit', () => rmSync(PASTA, { recursive: true, force: true }));

type Parametro = Ferramenta['parametros'][number];

export const PARAMETROS: Parametro[] = [
  { nome: 'entrada', tipo: 'arquivo', obrigatorio: true, descricao: 'Arquivo lido' },
  { nome: 'contagem', tipo: 'inteiro', obrigatorio: true, minimo: 3, maximo: 47, descricao: 'Quantidade' },
  { nome: 'ganho', tipo: 'numero', obrigatorio: false, padrao: 1.5, descricao: 'Ganho' },
  { nome: 'modo', tipo: 'opcao', obrigatorio: false, padrao: 'suave', opcoes: ['suave', 'forte'], descricao: 'Modo' },
  { nome: 'titulo', tipo: 'texto', obrigatorio: false, descricao: 'Titulo' },
  { nome: 'simular', tipo: 'sim_nao', obrigatorio: false, padrao: false, descricao: 'So simula' },
];

export function criarFerramenta(executar?: Ferramenta['executar'], nome = 'medir_mentira') {
  const chamadas: Record<string, unknown>[] = [];
  const ferramenta: Ferramenta = {
    nome,
    descricao: `Ferramenta de mentira ${nome}`,
    parametros: PARAMETROS,
    exemplo: `npm run cli -- ${nome} --entrada=a.wav --contagem=5`,
    gasta: false,
    executar: async (entrada, contexto) => {
      chamadas.push(entrada as Record<string, unknown>);
      if (executar) return executar(entrada, contexto);
      return { resultado: { volume: -14 }, avisos: ['fala baixa'], proximo: 'reduzir o ruido' };
    },
  };
  return { ferramenta, chamadas };
}

/** Saidas que guardam o que a casca escreve. */
export function coletar(agora?: () => number) {
  const saida: string[] = [];
  const erro: string[] = [];
  return {
    saidas: {
      stdout: (texto: string) => void saida.push(texto),
      stderr: (texto: string) => void erro.push(texto),
      ...(agora ? { agora } : {}),
    },
    stdout: () => saida.join(''),
    stderr: () => erro.join(''),
  };
}

export async function rodar(ferramenta: Ferramenta, args: string[]) {
  const c = coletar();
  const codigo = await executarFerramenta(ferramenta, args, c.saidas);
  return { codigo, stdout: c.stdout(), stderr: c.stderr() };
}

/** Le o stdout de `--json`: um objeto so, em uma linha, e nada mais. */
export function lerJson(stdout: string) {
  const linha = stdout.replace(/\n$/, '');
  assert.ok(!linha.includes('\n'), `stdout tem mais de uma linha: ${stdout}`);
  return JSON.parse(linha);
}
