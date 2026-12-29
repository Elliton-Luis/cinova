// Apoio dos testes da T37: a CLI num processo filho com o dublê de queda, e o registro dos navegadores.
// O ambiente isolado precisa ser o primeiro import (vem por plano_de_teste.ts).
import { PASTA_DADOS_TESTE, criarProjeto, gravarRoteiro, rodarCli, type Saida } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, mkdtempSync, readFileSync } from 'node:fs';
import path from 'node:path';

export { PASTA_DADOS_TESTE, rodarCli, type Saida };

export const DUBLE_DE_QUEDA = 'sem_sucesso_falso_duble.ts';

export const mensagemDeParada = (comando: string): string =>
  `O comando ${comando} parou antes de terminar. Execute de novo.`;

export type Rodada = Saida & { tudo: string; eventos: string[] };

export async function rodarComDuble(args: string[], env: Record<string, string> = {}): Promise<Rodada> {
  const log = path.join(mkdtempSync(path.join(PASTA_DADOS_TESTE, 'queda_')), 'navegadores.log');
  const r = await rodarCli(args, { dubles: [DUBLE_DE_QUEDA], env: { HS_LOG_DO_NAVEGADOR: log, ...env } });
  const eventos = existsSync(log) ? readFileSync(log, 'utf-8').split('\n').filter(Boolean) : [];
  return { ...r, tudo: `${r.stdout}\n${r.stderr}\n${eventos.join(', ')}`, eventos };
}

export const so = (r: Rodada, tipo: string): string[] => r.eventos.filter((e) => e.startsWith(`${tipo} `));

export function conferirQueNenhumFicouAberto(r: Rodada): void {
  const numeros = (tipo: string) => so(r, tipo).map((e) => e.split(' ')[1]).sort();
  assert.deepEqual(numeros('fecha'), numeros('abre'), r.tudo);
}

/** Projeto sem voz com uma cena, pronto para renderizar. */
export async function projetoDeUmaCena(nome: string): Promise<string> {
  const roteiro = gravarRoteiro(nome, ['== a doc_citacao | corte 1s | texto="a"'], [], 'documentario_escuro');
  return (await criarProjeto(roteiro)).id;
}
