// Do formato json-v2 da Speechmatics para o formato do projeto. Função pura.
import type { Palavra, Riso } from './tipos.ts';

type Alternativa = { content?: unknown; confidence?: unknown; speaker?: unknown };
type Item = { type?: unknown; start_time?: unknown; end_time?: unknown; alternatives?: Alternativa[] };
type Corpo = { results?: Item[]; audio_events?: Item[] };

const PESSOA_DESCONHECIDA = 'UU';

export function lerEstado(corpo: unknown): string | undefined {
  const { status, job } = (corpo ?? {}) as { status?: unknown; job?: { status?: unknown } };
  const estado = status ?? job?.status;
  return typeof estado === 'string' ? estado : undefined;
}

// O tempo do trecho vira tempo do vídeo original, com 3 casas.
function lerTempos(item: Item, inicio_s: number): { de: number; ate: number } {
  const { start_time: de, end_time: ate } = item;
  if (!Number.isFinite(de) || !Number.isFinite(ate)) throw new TypeError('Tempo ilegível.');
  const somar = (t: number) => Math.round((t + inicio_s) * 1_000) / 1_000;
  return { de: somar(de as number), ate: somar(ate as number) };
}

function traduzirPalavras(itens: Item[], inicio_s: number): Palavra[] {
  const pessoas = new Map<string, number>();
  const palavras: Palavra[] = [];
  let pontuacaoNoInicio = '';
  for (const item of itens) {
    const { content, confidence, speaker } = item.alternatives?.[0] ?? {};
    if (item.type === 'word' && (typeof content !== 'string' || !content)) throw new TypeError('Palavra sem texto.');
    if (typeof content !== 'string') continue;
    if (item.type === 'punctuation') {
      const anterior = palavras.at(-1);
      if (anterior) anterior.texto += content;
      else pontuacaoNoInicio += content;
    }
    if (item.type !== 'word') continue;
    const conhecida = typeof speaker === 'string' && speaker !== PESSOA_DESCONHECIDA;
    if (conhecida && !pessoas.has(speaker)) pessoas.set(speaker, pessoas.size + 1);
    palavras.push({
      texto: pontuacaoNoInicio + content,
      ...lerTempos(item, inicio_s),
      pessoa: conhecida ? pessoas.get(speaker)! : null,
      confianca: typeof confidence === 'number' ? confidence : 0,
    });
    pontuacaoNoInicio = '';
  }
  return palavras;
}

// Devolve undefined quando a resposta não tem o formato esperado.
export function traduzirTranscricao(corpo: unknown, inicio_s: number): { palavras: Palavra[]; risos: Riso[] } | undefined {
  const { results, audio_events: eventos = [] } = (corpo ?? {}) as Corpo;
  if (!Array.isArray(results) || !Array.isArray(eventos)) return undefined;
  try {
    return {
      palavras: traduzirPalavras(results, inicio_s),
      risos: eventos.filter((e) => e.type === 'laughter').map((e) => lerTempos(e, inicio_s)),
    };
  } catch (erro) {
    if (erro instanceof TypeError) return undefined;
    throw erro;
  }
}
