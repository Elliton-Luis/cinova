// FFmpeg vigiado: parado é encerrado; lento, não. O tempo total não tem limite.
import { executarProcesso, type ResultadoProcesso } from '../ambiente/processos.ts';
import { FalhaDeCorte } from './tipos.ts';

export const TEMPO_PARADO_MS = 120_000;

// Quadros entre dois sinais de vida: perto de 10 s de vídeo ou de som.
const QUADROS_POR_SINAL = { video: 300, som: 500 };

// Cadeia à parte que escreve no stdout enquanto a entrada é lida, mesmo antes do trecho começar a sair.
export function escreverSinalDeVida(entrada: string, tipo: 'video' | 'som'): string {
  const a = tipo === 'som' ? 'a' : '';
  return [
    `${entrada}${a}select='not(mod(n\\,${QUADROS_POR_SINAL[tipo]}))'`,
    `${a}metadata=mode=add:key=vivo:value=1`,
    `${a}metadata=mode=print:file=-:direct=1`,
    `${a}nullsink`,
  ].join(',');
}

type Opcoes = { cwd?: string; aoAndar?: (quadro: number) => void; tempoParadoMs?: number };

export async function rodarFfmpeg(args: string[], opcoes: Opcoes = {}): Promise<ResultadoProcesso> {
  const { cwd, aoAndar, tempoParadoMs = TEMPO_PARADO_MS } = opcoes;
  const parada = new AbortController();
  const vistos = new Map<string, string>();
  let relogio: NodeJS.Timeout | undefined;
  const reiniciar = () => {
    clearTimeout(relogio);
    relogio = setTimeout(() => parada.abort(), tempoParadoMs);
  };
  // O `-progress` repete os mesmos valores quando o FFmpeg para: só valor novo conta.
  const aoReceberSaida = (parte: Buffer) => {
    for (const [, chave, valor] of parte.toString().matchAll(/^(frame=|out_time_us=|frame:)\s*(\d+)/gm)) {
      if (vistos.get(chave!) === valor) continue;
      vistos.set(chave!, valor!);
      reiniciar();
      if (chave === 'frame=') aoAndar?.(Number(valor));
    }
  };
  reiniciar();
  try {
    const completos = ['-nostdin', '-y', '-nostats', '-progress', 'pipe:1', ...args];
    const resultado = await executarProcesso('ffmpeg', completos, { cwd, aoReceberSaida, sinal: parada.signal });
    if (parada.signal.aborted) {
      throw new FalhaDeCorte('ffmpeg_parado', `O FFmpeg parou de avançar por ${tempoParadoMs / 1000} s.`);
    }
    return resultado;
  } finally {
    clearTimeout(relogio);
  }
}
