// Quebra e tempo da legenda em tira de papel: a tela e o .srt usam os mesmos blocos.
import type { FalaTimeline } from '../contratos.ts';
import { juntarPalavras, palavrasVisiveis, quebrarLinhas } from './palavras.ts';

export const QUADROS_DA_TIRA_APOS_A_FALA = 10;
const LETRAS_POR_LINHA = { deitado: 34, em_pe: 22 };

export const fimDaTira = (falas: FalaTimeline[], i: number): number =>
  Math.min(falas[i].inicio + falas[i].duracao + QUADROS_DA_TIRA_APOS_A_FALA, falas[i + 1]?.inicio ?? Infinity, falas[i].legenda_ate ?? Infinity);

export function quebrarTira(fala: FalaTimeline, emPe: boolean) {
  const visiveis = palavrasVisiveis(fala);
  const linhas = quebrarLinhas(
    visiveis.map((p) => p.texto),
    emPe ? LETRAS_POR_LINHA.em_pe : LETRAS_POR_LINHA.deitado,
    visiveis.map((p) => p.separador),
  );
  return { visiveis, linhas };
}

export function listarTrechosDaTira(falas: FalaTimeline[], fps: number, emPe: boolean): { inicio_s: number; fim_s: number; linhas: string[] }[] {
  return falas.flatMap((f, i) => {
    const { visiveis, linhas } = quebrarTira(f, emPe);
    if (!visiveis.length) return [];
    const inicio = (li: number) => f.inicio + visiveis[linhas[li][0]].tempo[0];
    return linhas.map((linha, li) => ({
      inicio_s: inicio(li) / fps,
      fim_s: (li + 1 < linhas.length ? inicio(li + 1) : fimDaTira(falas, i)) / fps,
      linhas: [juntarPalavras(linha.map((j) => visiveis[j].texto), linha.map((j) => visiveis[j].separador))],
    })).filter((t) => t.fim_s > t.inicio_s);
  });
}
