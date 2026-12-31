// Barramento de voz da mixagem: cada arquivo normalizado e posto no seu tempo.
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, statSync } from 'node:fs';
import path from 'node:path';
import type { TimelineProjeto } from '../contratos.ts';
import {
  criarGrafo,
  gravarNo,
  juntarNos,
  PREPARO_DO_AUDIO,
  rodarFfmpeg,
  SR_FINAL,
  type GrafoDeAudio,
} from './grafo_ffmpeg.ts';

// Mais que isto num comando do FFmpeg passa do limite da linha de comando do Windows.
const CLIPES_POR_LOTE = 40;

type Clipe = { arquivo: string; atraso: number }; // atraso em amostras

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

function posicionarClipes(grafo: GrafoDeAudio, clipes: Clipe[], inicio = 0): string[] {
  return clipes.map(({ arquivo, atraso }) => {
    const i = grafo.adicionar(['-i', arquivo]);
    const amostras = atraso - inicio;
    grafo.filtros.push(`[${i}:a]${PREPARO_DO_AUDIO},adelay=${amostras}S|${amostras}S[f${i}]`);
    return `[f${i}]`;
  });
}

// Soma em WAV float, sem normalizar. O lote começa no seu primeiro clipe, para não gravar silêncio.
async function gravarLote(lote: Clipe[], destino: string): Promise<Clipe> {
  const inicio = lote.reduce((menor, c) => Math.min(menor, c.atraso), Infinity);
  const grafo = criarGrafo();
  const nos = posicionarClipes(grafo, lote, inicio);
  grafo.filtros.push(`${juntarNos(grafo, nos, 'lote')}anull[somado]`);
  await gravarNo(grafo, '[somado]', destino);
  return { arquivo: destino, atraso: inicio };
}

// Junta em lotes até caber num comando só: o comando não cresce com o número de clipes.
async function reduzirALotes(clipes: Clipe[], pastaInterm: string): Promise<Clipe[]> {
  const pasta = path.join(pastaInterm, 'lotes_de_voz');
  let restantes = clipes;
  for (let volta = 0; restantes.length > CLIPES_POR_LOTE; volta++) {
    mkdirSync(pasta, { recursive: true });
    const somados: Clipe[] = [];
    for (let i = 0; i < restantes.length; i += CLIPES_POR_LOTE) {
      const destino = path.join(pasta, `lote_${volta}_${somados.length}.wav`);
      somados.push(await gravarLote(restantes.slice(i, i + CLIPES_POR_LOTE), destino));
    }
    restantes = somados;
  }
  return restantes;
}

async function normalizarClipes(timeline: TimelineProjeto, pastaInterm: string, lufsVoz: number): Promise<Clipe[]> {
  const clipes: Clipe[] = [];
  for (const f of timeline.falas) {
    const arquivo = await normalizarVoz(f.arquivo, pastaInterm, lufsVoz);
    clipes.push({ arquivo, atraso: Math.round((f.inicio * SR_FINAL) / timeline.formato.fps) });
  }
  return clipes;
}

// O áudio único é cortado em cada pausa, e cada trecho anda o que as pausas anteriores somam.
// Uma entrada por trecho: com `asplit` e `atrim`, o FFmpeg trava.
function posicionarVozComPausas(grafo: GrafoDeAudio, arquivo: string, timeline: TimelineProjeto): string[] {
  const pausas = timeline.pausas!;
  const cortes = pausas.map((p) => Math.round(p.voz_s! * SR_FINAL));
  let atraso = 0;
  return [...cortes, null].map((corte, i) => {
    const de = i ? cortes[i - 1] : 0;
    const ate = corte === null ? '' : `:end_sample=${corte}`;
    const amostras = de + atraso;
    atraso += Math.round(((pausas[i]?.duracao ?? 0) * SR_FINAL) / timeline.formato.fps);
    const entrada = grafo.adicionar(['-i', arquivo]);
    grafo.filtros.push(`[${entrada}:a]${PREPARO_DO_AUDIO},atrim=start_sample=${de}${ate},asetpts=PTS-STARTPTS,adelay=${amostras}S|${amostras}S[t${i}]`);
    return `[t${i}]`;
  });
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
    if (timeline.pausas?.length) nos.push(...posicionarVozComPausas(grafo, norm, timeline));
    else {
      const i = grafo.adicionar(['-i', norm]);
      grafo.filtros.push(`[${i}:a]${PREPARO_DO_AUDIO},apad,atrim=0:${T}[voz_unica]`);
      nos.push('[voz_unica]');
    }
  } else {
    const clipes = await normalizarClipes(timeline, pastaIntermediarios, lufsVoz);
    nos.push(...posicionarClipes(grafo, await reduzirALotes(clipes, pastaIntermediarios)));
  }
  if (!nos.length) return null;
  grafo.filtros.push(`${juntarNos(grafo, nos, 'voz_raw')}apad,atrim=0:${T}[voz]`);
  return '[voz]';
}
