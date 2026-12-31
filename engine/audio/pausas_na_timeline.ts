// Onde a voz é cortada e até quando a legenda fica antes de uma pausa.
import { existsSync } from 'node:fs';
import { executarProcesso } from '../ambiente/processos.ts';
import type { CenaRoteiro, FalaTimeline } from '../contratos.ts';
import { LEGENDA_ANTES_DA_PAUSA_S } from '../roteiro/pausa.ts';
import type { ResultadoAudioUnico, ResultadoAudioVoz } from './adaptadores_voz.ts';

const TAXA = 8000;
const PASSO_S = 0.01;
const PASSOS_DO_SILENCIO = 4; // 40 ms
const SILENCIO_ABAIXO_DA_VOZ_DB = 20;
const PISO_DE_COMPARACAO_DB = 40; // abaixo disto todo silêncio vale igual
const FOLGA_DO_ALINHAMENTO_ESTIMADO_S = 0.3;

type Intervalo = [number, number];
export type Corte = { voz_s: number; proxima_fala_s: number };

// Os instantes reais das palavras de cada cena com fala, na ordem do roteiro. Cena muda fica vazia.
function listarPalavras(audio: ResultadoAudioUnico, cenas: CenaRoteiro[]): Intervalo[][] {
  return cenas.map((c) => {
    const aln = audio.cenas.find((a) => a.id === c.id);
    if (!aln || !c.falas.some((f) => f.texto.trim())) return [];
    const palavras = (aln.palavras ?? []).flatMap((p): Intervalo[] => (p ? [[p[0], p[1]]] : []));
    return palavras.length ? palavras : [[aln.fala_inicio_s, aln.fala_fim_s]];
  });
}

/** A potência de cada passo de 10 ms do áudio; null sem arquivo que abra. */
async function lerPotencias(arquivo: string): Promise<number[] | null> {
  if (!existsSync(arquivo)) return null;
  // O PCM é binário: os bytes vêm das partes, não do texto em `saida`.
  const partes: Buffer[] = [];
  const r = await executarProcesso('ffmpeg', ['-v', 'error', '-i', arquivo, '-ac', '1', '-ar', String(TAXA), '-f', 's16le', '-'], {
    aoReceberSaida: (parte) => partes.push(parte),
  }).catch(() => null);
  const pcm = Buffer.concat(partes);
  if (r?.codigo !== 0 || !pcm.length) return null;
  const porPasso = TAXA * PASSO_S;
  const potencias: number[] = [];
  for (let i = 0; i + porPasso * 2 <= pcm.length; i += porPasso * 2) {
    let soma = 0;
    for (let j = 0; j < porPasso; j++) soma += (pcm.readInt16LE(i + j * 2) / 32768) ** 2;
    potencias.push(soma / porPasso);
  }
  return potencias;
}

/** Lida antes de montar a timeline, e só para voz externa com pausa no roteiro. */
export async function lerVozDasPausas(cenas: CenaRoteiro[], audio: ResultadoAudioVoz): Promise<number[] | null> {
  return audio.modo === 'externo' && cenas.some((c) => c.pausa) ? lerPotencias(audio.arquivoAbsoluto) : null;
}

const emDb = (potencia: number) => 10 * Math.log10(potencia + 1e-12);

function medirVoz(potencias: number[], palavras: Intervalo[]): number {
  const faladas = palavras.flatMap(([de, ate]) => potencias.slice(Math.floor(de / PASSO_S), Math.ceil(ate / PASSO_S)));
  return emDb(faladas.reduce((a, b) => a + b, 0) / Math.max(1, faladas.length));
}

/** O meio do trecho mais silencioso entre `de` e `ate`; null sem 40 ms de silêncio. */
function procurarSilencio(potencias: number[], [de, ate]: Intervalo, voz: number, preferido: number): number | null {
  let melhor: { t: number; db: number; longe: number } | null = null;
  const ultimo = Math.min(potencias.length, Math.round(ate / PASSO_S)) - PASSOS_DO_SILENCIO;
  for (let i = Math.max(0, Math.round(de / PASSO_S)); i <= ultimo; i++) {
    const pior = emDb(Math.max(...potencias.slice(i, i + PASSOS_DO_SILENCIO)));
    if (pior > voz - SILENCIO_ABAIXO_DA_VOZ_DB) continue;
    const t = (i + PASSOS_DO_SILENCIO / 2) * PASSO_S;
    const lugar = { t, db: Math.max(pior, voz - PISO_DE_COMPARACAO_DB), longe: Math.abs(t - preferido) };
    if (!melhor || lugar.db < melhor.db || (lugar.db === melhor.db && lugar.longe < melhor.longe)) melhor = lugar;
  }
  return melhor?.t ?? null;
}

// O corte fica no silêncio entre a última palavra até esta cena e a primeira depois dela. O áudio confirma.
export function escolherCorteDaVoz(audio: ResultadoAudioUnico, cenas: CenaRoteiro[], indice: number, potencias: number[] | null): Corte | null {
  const palavras = listarPalavras(audio, cenas);
  const antes = palavras.slice(0, indice + 1).flat().at(-1)?.[1] ?? 0;
  const proxima = palavras.slice(indice + 1).flat()[0]?.[0];
  const proxima_fala_s = proxima ?? Infinity;
  const limite = proxima ?? audio.duracao_s;
  // Entre silêncios iguais vale o meio: longe do fim de uma palavra e do começo da outra.
  const preferido = (antes + limite) / 2;
  if (!potencias) return { voz_s: preferido, proxima_fala_s };
  const folga = audio.metodo === 'proporcional' ? FOLGA_DO_ALINHAMENTO_ESTIMADO_S : 0;
  const janela: Intervalo = [Math.min(antes, limite) - folga, Math.max(antes, limite) + folga];
  const silencio = procurarSilencio(potencias, janela, medirVoz(potencias, palavras.flat()), preferido);
  // Sem fala depois, o fim do áudio não parte palavra.
  const voz_s = silencio ?? (proxima === undefined ? audio.duracao_s : null);
  return voz_s === null ? null : { voz_s, proxima_fala_s };
}

export function limitarLegendaAntesDaPausa(fala: FalaTimeline | undefined, fps: number): void {
  if (!fala) return;
  const fins = (fala.palavras ?? []).flatMap((p) => (p ? [p[1]] : []));
  fala.legenda_ate = fala.inicio + (fins.length ? Math.max(...fins) : fala.duracao) + Math.floor(LEGENDA_ANTES_DA_PAUSA_S * fps);
}
