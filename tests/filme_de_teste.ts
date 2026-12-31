// Apoio da T33: quadros no Remotion de verdade com o efeito de filme antigo, a legenda à escolha.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before } from 'node:test';
// Importado aqui, antes de qualquer dublê: o apoio desenha com o Remotion de verdade.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderFrames, renderStill, selectComposition } from '@remotion/renderer';
import { tolerarCacheDisputado } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';
import { escolherGl } from '../engine/ambiente/video.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { lerPixels, type Png } from './quadro_de_teste.ts';
import { servir } from './servidor_de_teste.ts';

export const [LARGURA, ALTURA] = [480, 270];
const chromiumOptions = { gl: escolherGl() };
let serveUrl = '';
let pacote = '';
let servidor: Awaited<ReturnType<typeof servir>>;
let navegador: Awaited<ReturnType<typeof openBrowser>>;

export function linha(cenas: string[], cabecalho: string[] = [], perfil = 'ensaio_escuro'): TimelineProjeto {
  const texto = ['titulo: Filme', `perfil: ${perfil}`, 'formato: 16:9', 'fps: 24', 'musica: nenhuma',
    ...cabecalho, ...cenas, ''].join('\n');
  const tl = montarTimelineProjeto(interpretarRoteiro(texto), carregarPerfil(perfil), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [], falas: [] };
}

const comum = (timeline: TimelineProjeto, legenda: boolean) => ({
  serveUrl, inputProps: { timeline, semAudio: true, exibirLegendaReact: legenda }, chromiumOptions,
  puppeteerInstance: navegador, timeoutInMilliseconds: 120_000,
});

export async function png(timeline: TimelineProjeto, frame: number, legenda = false): Promise<Png> {
  const opcoes = comum(timeline, legenda);
  const composition = await esperarPasso('escolher a composição', selectComposition({ ...opcoes, id: 'projeto2d' }));
  const { buffer } = await esperarPasso('renderizar o quadro', renderStill({ ...opcoes, composition, frame, scale: 0.25, imageFormat: 'png' }));
  assert.ok(buffer);
  return Object.assign(buffer, { refazer: () => png(timeline, frame, legenda) });
}

export const rgb = async (timeline: TimelineProjeto, frame: number, legenda = false): Promise<Buffer> =>
  lerPixels(await png(timeline, frame, legenda));

/** Um trecho renderizado em sequência, como um segmento: cada quadro em PNG, pelo número dele. */
export async function trecho(
  timeline: TimelineProjeto, frameRange: [number, number], aoQuadro: (png: Buffer, frame: number) => void,
  concurrency: number | null = 1,
): Promise<void> {
  const opcoes = comum(timeline, false);
  const composition = await esperarPasso('escolher a composição', selectComposition({ ...opcoes, id: 'projeto2d' }));
  await esperarPasso('renderizar o trecho', renderFrames({
    ...opcoes, composition, frameRange, scale: 0.25, imageFormat: 'png', outputDir: null, muted: true,
    concurrency, onStart: () => {}, onFrameUpdate: () => {}, onFrameBuffer: aoQuadro,
  }));
}

/** Média do quadrado da diferença entre dois quadros. 0 é igual. */
export function diferenca(a: Buffer, b: Buffer): number {
  assert.equal(a.length, b.length);
  let soma = 0;
  for (let i = 0; i < a.length; i++) soma += (a[i] - b[i]) ** 2;
  return soma / a.length;
}

/** Imagens lisas, nomeadas pela cor, e um quadro de quatro cores para os movimentos aparecerem. */
export function prepararFilme(): void {
  before(async () => {
    const intermediarios = path.join(PASTA_DADOS_TESTE, 'filme');
    mkdirSync(intermediarios, { recursive: true });
    const publicDir = prepararPublicDirProjeto(linha(['== c1 ensaio_frase | 3s | texto="Base"']), PASTA_DADOS_TESTE, intermediarios);
    for (const [nome, cor] of [['vermelho', 'ff0000'], ['medio', 'a0a0a0']]) {
      ffmpeg(['-f', 'lavfi', '-i', `color=0x${cor}:s=1600x900`, '-frames:v', '1', path.join(publicDir, `${nome}.png`)]);
    }
    const fontes = ['ff0000', '00c800', '0000ff', 'ffff00'].flatMap((cor) => ['-f', 'lavfi', '-i', `color=0x${cor}:s=800x450`]);
    ffmpeg([...fontes, '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack',
      '-frames:v', '1', path.join(publicDir, 'quadrantes.png')]);
    pacote = await esperarPasso('empacotar os arquivos do vídeo', bundle({ entryPoint: path.join(DIR_ENGINE, 'video/entrada_render.tsx'), publicDir, webpackOverride: tolerarCacheDisputado }));
    servidor = await servir(pacote);
    serveUrl = servidor.url;
    navegador = await esperarPasso('abrir o navegador', openBrowser('chrome', { chromiumOptions, browserExecutable: process.env.HS_CHROME || undefined }));
  });
  after(async () => {
    await navegador?.close({ silent: true });
    await servidor?.fechar();
    if (pacote) rmSync(pacote, { recursive: true, force: true });
  });
}
