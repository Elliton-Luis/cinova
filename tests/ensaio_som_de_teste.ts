// Apoio dos testes da T24: timeline com palavras no tempo pedido, áudio sintético e medidas do WAV.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync } from 'node:fs';
import path from 'node:path';
import type { AlinhamentoCenaUnico } from '../engine/audio/adaptadores_voz.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { mixarTimelineDoProjeto, montarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { FalaTimeline, ManifestoProjeto, PerfilVideo, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export { PASTA_DADOS_TESTE, ffmpeg };
export const FPS = 24;
export const ensaio = (): PerfilVideo => carregarPerfil('ensaio_escuro');

/** Cabeçalho dos cenários que medem só efeitos e música, sem o som do filme. */
export const SEM_SOM_DO_FILME = ['musica: nenhuma', 'som_do_filme: nao'];

export type Cena = {
  tipo?: string;
  params?: string;
  segundos?: number;
  sons?: string[]; // linhas `~`, sem o `~`
  falas?: [string, number][]; // palavra e segundo desde o começo da cena
};

export function textoDoRoteiro(cenas: Cena[], cabecalho: string[] = ['musica: nenhuma'], perfil = 'ensaio_escuro'): string {
  const blocos = cenas.map((c, i) =>
    [
      `== c${i} ${c.tipo ?? 'ensaio_frase'} | corte ${c.segundos ?? 10}s | ${c.params ?? 'texto="Ideia"'}`,
      ...(c.sons ?? []).map((s) => `~ ${s}`),
      ...(c.falas?.length ? [c.falas.map(([p]) => p).join(' ')] : []),
    ].join('\n'),
  );
  return ['titulo: Som', `perfil: ${perfil}`, `fps: ${FPS}`, ...cabecalho, ...blocos, ''].join('\n');
}

/** Sons da timeline como [nome, quadro absoluto], em ordem de tempo. Áudio externo alinhado. */
export function sonsDe(cenas: Cena[], perfil: PerfilVideo = ensaio()): [string, number][] {
  const roteiro = interpretarRoteiro(textoDoRoteiro(cenas, ['musica: nenhuma'], 'ensaio_escuro'));
  let inicio = 0;
  const alinhadas: AlinhamentoCenaUnico[] = cenas.map((c, i) => {
    const de = inicio;
    inicio += c.segundos ?? 10;
    const palavras = (c.falas ?? []).map(([, t]): [number, number] => [de + t, de + t + 0.2]);
    return { id: `c${i}`, inicio_s: de, fim_s: inicio, fala_inicio_s: de, fala_fim_s: inicio, palavras };
  });
  const audio = { modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: inicio, metodo: 'teste', cenas: alinhadas };
  return ordenar(montarTimelineProjeto(roteiro, perfil, audio, (nome) => nome));
}

export const ordenar = (tl: TimelineProjeto): [string, number][] =>
  tl.sons.map((s): [string, number] => [s.arquivo, s.inicio]).sort((a, b) => a[1] - b[1] || a[0].localeCompare(b[0]));

export const nomes = (sons: [string, number][]): string[] => sons.map(([n]) => n);

export const pastaNova = (): string => {
  const pasta = mkdtempSync(path.join(PASTA_DADOS_TESTE, 'som_'));
  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  mkdirSync(path.join(pasta, 'originais'), { recursive: true });
  return pasta;
};

/** Grava em assets/musicas uma faixa estéreo com a expressão do aevalsrc e devolve o caminho do roteiro. */
export function gravarFaixa(nome: string, expressao: string, segundos: number): string {
  ffmpeg(['-f', 'lavfi', '-i', `aevalsrc='${expressao}':s=48000:d=${segundos}`, '-ac', '2',
    path.join(PASTA_DADOS_TESTE, 'assets', 'musicas', `${nome}.wav`)]);
  return `assets/musicas/${nome}.wav`;
}

export const tom = (nome: string, hz: number, amplitude: number, segundos = 14): string =>
  gravarFaixa(nome, `${amplitude}*sin(2*PI*${hz}*t)`, segundos);

/** Voz sintética: tons de 200 e 350 Hz só nos trechos pedidos (segundos). */
export function gravarVoz(arquivo: string, trechos: [number, number][], segundos: number): void {
  const ligada = trechos.map(([a, b]) => `between(t,${a},${b})`).join('+');
  ffmpeg(['-f', 'lavfi', '-i', `aevalsrc='(${ligada})*(0.2*sin(2*PI*200*t)+0.2*sin(2*PI*350*t))':s=48000:d=${segundos}`,
    '-ac', '2', arquivo]);
}

export type Mixagem = {
  musica?: string; // linha `musica:` do cabeçalho
  perfil?: PerfilVideo;
  segundos?: number;
  voz?: [number, number][]; // um áudio único com fala nesses trechos
  clipes?: [number, number][]; // uma fala por clipe nesses trechos
};

/** Mixa de verdade uma timeline de uma cena, pelo mesmo caminho do pipeline. */
export async function mixar(m: Mixagem): Promise<{ wav: string; timeline: TimelineProjeto; pasta: string }> {
  const segundos = m.segundos ?? 12;
  const perfil = m.perfil ?? ensaio();
  const pasta = pastaNova();
  const roteiro = interpretarRoteiro(textoDoRoteiro([{ segundos }], [m.musica ?? 'musica: nenhuma']));
  const fala = (id: string, arquivo: string, de: number, ate: number): FalaTimeline => ({
    id, arquivo, quem: 'narrador', texto: 'fala', inicio: Math.round(de * FPS),
    duracao: Math.round((ate - de) * FPS), palavras: [[0, Math.round((ate - de) * FPS)]],
  });
  const falas: FalaTimeline[] = [];
  let audioUnico: string | undefined;
  if (m.voz) {
    audioUnico = path.join(pasta, 'originais', 'voz.wav');
    gravarVoz(audioUnico, m.voz, segundos);
    m.voz.forEach(([de, ate], i) => falas.push(fala(`f${i}`, audioUnico!, de, ate)));
  }
  (m.clipes ?? []).forEach(([de, ate], i) => {
    const clipe = path.join(pasta, 'originais', `clipe${i}.wav`);
    gravarVoz(clipe, [[0, ate - de]], ate - de);
    falas.push(fala(`f${i}`, clipe, de, ate));
  });
  const timeline: TimelineProjeto = {
    titulo: 'Som', perfil: perfil.id, formato: roteiro.formato, duracao: segundos * FPS, tema: perfil.tema,
    legenda: perfil.legenda, legendas: false, grao_1080p: 0, vinheta: 0,
    ...(audioUnico ? { audio_unico: audioUnico, metodo_alinhamento: 'teste' } : {}),
    ...(roteiro.musica ? { musica: roteiro.musica } : {}),
    cenas: [{ id: 'c0', tipo: 'ensaio_frase', transicao: 'corte', params: { texto: 'Ideia' }, inicio: 0, duracao: segundos * FPS }],
    falas, sons: [],
  };
  const wav = path.join(pasta, 'audio_final.wav');
  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);
  return { wav, timeline, pasta };
}

/** Roteiro sem voz pelo caminho do pipeline: monta a timeline, acha os sons e mixa. */
export async function mixarSemVoz(
  cenas: Cena[], pasta = pastaNova(), cabecalho?: string[],
): Promise<{ wav: string; timeline: TimelineProjeto }> {
  const perfil = ensaio();
  const roteiro = interpretarRoteiro(textoDoRoteiro(cenas, cabecalho));
  const manifesto = { modo_voz: 'sem_voz', idioma: 'pt-br', caminhos: {} } as unknown as ManifestoProjeto;
  const timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pasta);
  const wav = path.join(pasta, 'audio_final.wav');
  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);
  return { wav, timeline };
}

export function amostras(wav: string, de = 0, segundos?: number): Float32Array {
  const trecho = segundos === undefined ? [] : ['-ss', String(de), '-t', String(segundos)];
  const r = spawnSync('ffmpeg', ['-v', 'error', ...trecho, '-i', wav, '-ac', '1', '-ar', '48000', '-f', 'f32le', '-'],
    { maxBuffer: 64 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  return new Float32Array(new Uint8Array(r.stdout).buffer);
}

/** Nível RMS, em dB, só das frequências pedidas, entre dois segundos. */
export function nivel(x: Float32Array, hz: number[], de: number, ate: number): number {
  const i0 = Math.round(de * 48000);
  const n = Math.round((ate - de) * 48000);
  const potencia = hz.reduce((soma, f) => {
    let re = 0;
    let im = 0;
    for (let k = 0; k < n; k++) {
      const fase = (2 * Math.PI * f * k) / 48000;
      re += x[i0 + k] * Math.cos(fase);
      im += x[i0 + k] * Math.sin(fase);
    }
    return soma + (2 * (re * re + im * im)) / (n * n);
  }, 0);
  return 10 * Math.log10(potencia + 1e-20);
}

function ebur128(wav: string): string {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', wav, '-af', 'ebur128=peak=sample', '-f', 'null', '-'],
    { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  return r.stderr;
}

export function lufsIntegrado(wav: string): number {
  const log = ebur128(wav);
  return Number(/I:\s*(-?[\d.]+) LUFS/.exec(log.slice(log.lastIndexOf('Summary:')))![1]);
}

/** Maior loudness momentâneo (400 ms) e pico de amostra do arquivo. */
export function momentoMaisAlto(wav: string): { lufs: number; pico: number } {
  const log = ebur128(wav);
  const momentos = [...log.matchAll(/\sM:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const pico = /Peak:\s*(-?[\d.]+) dBFS/.exec(log.slice(log.lastIndexOf('Summary:')))![1];
  return { lufs: Math.max(...momentos), pico: Number(pico) };
}
