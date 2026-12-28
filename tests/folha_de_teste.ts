// Apoio dos testes da folha rápida: projetos curtos e a CLI com o Remotion trocado por dublê.
import { criarProjeto, gravarRoteiro, PASTA_DADOS_TESTE, rodarCli, type Projeto } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import type { TimelineProjeto } from '../engine/contratos.ts';

export type Pedido = { tipo: 'navegador' | 'quadro' | 'clipe'; cena: string; frame: number; legenda: boolean; timeline: TimelineProjeto };

let contador = 0;
export const FOLHA = 'intermediarios/folha_rapida.jpg';
export const nomeDaCena = (i: number): string => `c${String(i).padStart(2, '0')}`;
export const cenas = (n: number): string[] =>
  Array.from({ length: n }, (_, i) => `== ${nomeDaCena(i)} ensaio_frase | 3s | texto="Ideia ${i}"`);

export const novoProjeto = (linhas: string[], cabecalho: string[] = []): Promise<Projeto> =>
  criarProjeto(gravarRoteiro(`folha${++contador}`, linhas, cabecalho));

/** Roda a CLI com o dublê e devolve a saída e o que foi pedido ao Remotion. */
export async function comDuble(args: string[], dubles: string[] = [], env: Record<string, string> = {}) {
  const log = path.join(PASTA_DADOS_TESTE, `render_${++contador}.jsonl`);
  writeFileSync(log, '');
  const r = await rodarCli(args, { dubles: ['folha_rapida_duble.ts', ...dubles], env: { HS_LOG_DE_RENDER: log, ...env } });
  const pedidos: Pedido[] = readFileSync(log, 'utf-8').split('\n').filter(Boolean).map((l) => JSON.parse(l));
  return { ...r, pedidos, quadros: pedidos.filter((p) => p.tipo === 'quadro') };
}

export async function folha(projeto: Projeto, ...extras: string[]) {
  const r = await comDuble(['conferir', projeto.id, '--folha', ...extras]);
  assert.equal(r.status, 0, `${r.stderr}\n${r.stdout}`);
  return r;
}
