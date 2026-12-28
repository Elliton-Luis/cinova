// Folha rápida: um quadro parado de cada cena escolhida, sem legenda, som, nome do canal nem filme antigo.
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import { DIR_ENGINE } from '../caminhos.ts';
import type { CenaTimeline, TimelineProjeto } from '../contratos.ts';
import { lerComeco, tempoDaCena } from '../roteiro/comeco_vazio.ts';
import { listarPalavrasDaCena } from '../roteiro/tempo_dos_elementos.ts';
import { montarFolhaContatoDeMiniaturas } from './miniaturas.ts';
import { prepararPublicDirProjeto } from './pasta_publica.ts';
import { renderizarQuadrosParados } from './quadros_parados.ts';

export const QUADROS_DA_FOLHA = 9;
const COLUNAS_DA_FOLHA = 3;
const ESCALA_DA_FOLHA = 1 / 3;
const QUADROS_DA_ENTRADA_DO_SELO = 8;

/** Mais cenas que quadros: a primeira, a última e as outras em intervalos iguais. */
export function escolherCenasDaFolha<T>(cenas: T[]): T[] {
  if (cenas.length <= QUADROS_DA_FOLHA) return cenas;
  const passo = (cenas.length - 1) / (QUADROS_DA_FOLHA - 1);
  return Array.from({ length: QUADROS_DA_FOLHA }, (_, i) => cenas[Math.round(i * passo)]);
}

// Primeiro quadro com tudo na tela, contado do começo da cena. Sem a regra da cena, vale o último.
export function calcularQuadroCompleto(timeline: TimelineProjeto, cena: CenaTimeline): number {
  const ultimo = cena.duracao - 1;
  const daCena = METADADOS_CENAS[cena.tipo]?.quadro_completo?.(cena.params, listarPalavrasDaCena(timeline.falas, cena), tempoDaCena(timeline, timeline.cenas.findIndex((c) => c.id === cena.id)));
  const dosSelos = (cena.selos ?? []).map((s) => s.entra + QUADROS_DA_ENTRADA_DO_SELO);
  const { atraso } = lerComeco(timeline, timeline.cenas.findIndex((c) => c.id === cena.id));
  return Math.max(0, Math.min(ultimo, Math.max(daCena ?? ultimo, atraso, ...dosSelos)));
}

// Na folha, o selo que já saiu aparece. Menos o que deu o lugar a outro: os dois juntos se cobririam.
export function manterSelosNaTela(cena: CenaTimeline): { cena: CenaTimeline; avisos: string[] } {
  const avisos: string[] = [];
  const selos = cena.selos?.map((selo) => {
    const deuOLugar = cena.selos!.some((outro) => outro !== selo && outro.lugar === selo.lugar && outro.entra >= selo.sai);
    if (!deuOLugar) return { ...selo, fica_na_tela: true as const };
    avisos.push(`Cena "${cena.id}": o selo "${path.basename(selo.imagem)}" divide o lugar com outro e não aparece na folha.`);
    return selo;
  });
  return { cena: { ...cena, ...(selos ? { selos } : {}) }, avisos };
}

export async function renderizarFolhaRapida(opcoes: {
  timeline: TimelineProjeto;
  cenas: CenaTimeline[];
  pastaProjeto: string;
  saidaJpg: string;
}): Promise<void> {
  const { timeline, cenas, pastaProjeto, saidaJpg } = opcoes;
  const intermediarios = path.dirname(saidaJpg);
  const pastaQuadros = path.join(intermediarios, 'folha_rapida');
  rmSync(saidaJpg, { force: true });
  mkdirSync(pastaQuadros, { recursive: true });
  const escolhidas = new Map(cenas.map((c) => [c.id, c]));
  // A folha confere o conteúdo: sai sem o filme antigo.
  const naFolha = { ...timeline, filme_antigo: 0, cenas: timeline.cenas.map((c) => escolhidas.get(c.id) ?? c) };
  const inputProps = { timeline: naFolha, semAudio: true, exibirLegendaReact: false };
  const quadros = cenas.map((c, i) => ({
    inputProps,
    quadro: c.inicio + calcularQuadroCompleto(timeline, c),
    saida: path.join(pastaQuadros, `${i}.jpg`),
  }));
  try {
    await renderizarQuadrosParados({
      entrada: path.join(DIR_ENGINE, 'video/entrada_render.tsx'),
      composicao: 'projeto2d',
      publicDir: prepararPublicDirProjeto(timeline, pastaProjeto, intermediarios),
      quadros,
      escala: ESCALA_DA_FOLHA,
    });
    await montarFolhaContatoDeMiniaturas(quadros.map((q) => q.saida), saidaJpg, { colunas: COLUNAS_DA_FOLHA, exigirTodas: true });
  } finally {
    rmSync(pastaQuadros, { recursive: true, force: true });
  }
}
