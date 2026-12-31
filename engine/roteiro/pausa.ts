// A pausa contemplativa: tempo que o roteiro acrescenta depois da fala de uma cena.
import type { CenaRoteiro, PerfilVideo } from '../contratos.ts';
import { dividirPalavras } from './palavras.ts';

const PAUSA_MINIMA_S = 0.5;
const PAUSA_MAXIMA_S = 4;
const PAUSA_LONGA_S = 2.5;
// Muita pausa deixa o vídeo parado: até 2 ao todo; acima de 3 minutos, 1 a cada minuto e meio.
const MAXIMO_DE_PAUSAS = 2;
const VIDEO_LONGO_S = 180;
const SEGUNDOS_POR_PAUSA_NO_LONGO = 90;
// Sem o áudio, a duração do vídeo sai do número de palavras.
export const PALAVRAS_POR_SEGUNDO = 2.5;
const CENA_SEM_FALA_S = 3.5;
export const LEGENDA_ANTES_DA_PAUSA_S = 0.4;

/** Tira `pausa` dos parâmetros: ela é do tempo da cena, e o desenho não a recebe. */
export function separarPausa(params: Record<string, unknown>): Pick<CenaRoteiro, 'pausa' | 'pausa_recusada'> {
  if (!('pausa' in params)) return {};
  const { pausa } = params;
  delete params.pausa;
  const vale = typeof pausa === 'number' && pausa >= PAUSA_MINIMA_S && pausa <= PAUSA_MAXIMA_S;
  return vale ? { pausa } : { pausa_recusada: String(pausa) };
}

export function listarErrosDePausa(cenas: CenaRoteiro[]): string[] {
  return cenas
    .filter((c) => c.pausa_recusada !== undefined)
    .map((c) => `Cena "${c.id}": pausa="${c.pausa_recusada}" não vale. Use um número de ${PAUSA_MINIMA_S} a ${PAUSA_MAXIMA_S} segundos.`);
}

// Sem contar a pausa.
export function estimarSegundos(cena: CenaRoteiro): number {
  const palavras = cena.falas.flatMap((f) => dividirPalavras(f.texto)).length;
  const daFala = palavras ? palavras / PALAVRAS_POR_SEGUNDO : CENA_SEM_FALA_S;
  return Math.max(cena.duracao_min ?? 0, palavras || !cena.duracao_min ? daFala : 0);
}

// Só o perfil com `ritmo.avisa_no_validar` pede o aviso antes do áudio.
function listarAvisosDeCenaLonga(cenas: CenaRoteiro[], ritmo: PerfilVideo['ritmo']): string[] {
  if (!ritmo?.avisa_no_validar) return [];
  return cenas
    .filter((c) => estimarSegundos(c) > ritmo.max_s)
    .map((c) => `Cena "${c.id}": cerca de ${estimarSegundos(c).toFixed(1)} s sem contar a pausa, mais de ${ritmo.max_s} s. Divida em 2 ou mais cenas.`);
}

export function listarAvisosDePausa(cenas: CenaRoteiro[], ritmo?: PerfilVideo['ritmo']): string[] {
  const comPausa = cenas.filter((c) => c.pausa);
  const avisos = comPausa
    .filter((c) => c.pausa! > PAUSA_LONGA_S)
    .map((c) => `Cena "${c.id}": pausa de ${c.pausa} s passa de ${PAUSA_LONGA_S} s. O vídeo parece parado.`);
  const total = cenas.reduce((soma, c) => soma + estimarSegundos(c) + (c.pausa ?? 0), 0);
  const maximo = total > VIDEO_LONGO_S ? Math.max(MAXIMO_DE_PAUSAS, Math.floor(total / SEGUNDOS_POR_PAUSA_NO_LONGO)) : MAXIMO_DE_PAUSAS;
  if (comPausa.length > maximo) {
    avisos.push(`Há ${comPausa.length} pausas em cerca de ${Math.round(total)} s. Use no máximo ${maximo}: na virada da ideia e na conclusão.`);
  }
  return [...avisos, ...listarAvisosDeCenaLonga(cenas, ritmo)];
}
