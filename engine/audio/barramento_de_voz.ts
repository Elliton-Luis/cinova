// Barramento de voz da mixagem: cada arquivo normalizado e posto no seu tempo.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { TimelineProjeto } from '../contratos.ts';
import { juntarNos, PREPARO_DO_AUDIO, rodarFfmpeg, SR_FINAL, type GrafoDeAudio } from './grafo_ffmpeg.ts';

async function normalizarVoz(origemAbs: string, pastaInterm: string, lufsAlvo = -16): Promise<string> {
  const h = createHash('sha1').update(origemAbs).update(String(lufsAlvo)).digest('hex').slice(0, 10);
  const destino = path.join(pastaInterm, 'falas_norm', `${h}_${path.basename(origemAbs)}.wav`);
  if (existsSync(destino) && statSync(destino).mtimeMs >= statSync(origemAbs).mtimeMs) {
    return destino;
  }
  mkdirSync(path.dirname(destino), { recursive: true });
  await rodarFfmpeg([
    '-i',
    origemAbs,
    '-af',
    `loudnorm=I=${lufsAlvo.toFixed(1)}:TP=-1.5:LRA=11`,
    '-ar',
    String(SR_FINAL),
    '-ac',
    '2',
    destino,
  ]);
  return destino;
}

// A voz já no tamanho do vídeo, ou null sem voz.
export async function adicionarVoz(
  grafo: GrafoDeAudio,
  timeline: TimelineProjeto,
  pastaIntermediarios: string,
  lufsVoz: number,
): Promise<string | null> {
  const T = (timeline.duracao / timeline.formato.fps).toFixed(3);
  const nos: string[] = [];
  if (timeline.audio_unico) {
    const norm = await normalizarVoz(timeline.audio_unico, pastaIntermediarios, lufsVoz);
    const i = grafo.adicionar(['-i', norm]);
    grafo.filtros.push(`[${i}:a]${PREPARO_DO_AUDIO},apad,atrim=0:${T}[voz_unica]`);
    nos.push('[voz_unica]');
  } else {
    for (const f of timeline.falas) {
      const norm = await normalizarVoz(f.arquivo, pastaIntermediarios, lufsVoz);
      const i = grafo.adicionar(['-i', norm]);
      const atraso = Math.round((f.inicio * SR_FINAL) / timeline.formato.fps);
      grafo.filtros.push(`[${i}:a]${PREPARO_DO_AUDIO},adelay=${atraso}S|${atraso}S[f${i}]`);
      nos.push(`[f${i}]`);
    }
  }
  if (!nos.length) return null;
  grafo.filtros.push(`${juntarNos(grafo, nos, 'voz_raw')}apad,atrim=0:${T}[voz]`);
  return '[voz]';
}
