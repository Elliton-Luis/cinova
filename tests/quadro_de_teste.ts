// Um quadro de uma cena no Remotion de verdade, em escala pequena, e as medidas sobre ele.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before } from 'node:test';
// Importado aqui, antes de qualquer dublê: o apoio desenha com o Remotion de verdade.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { tolerarCacheDisputado } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';
import { escolherGl } from '../engine/ambiente/video.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { repetirSeDiferem, type Refazivel } from './repetir_quadro_de_teste.ts';
import { servir } from './servidor_de_teste.ts';

const PRAZO_MS = 120_000;
const chromiumOptions = { gl: escolherGl() };
let serveUrl = '';
let pacote = '';
let servidor: Awaited<ReturnType<typeof servir>>;
let navegador: Awaited<ReturnType<typeof openBrowser>>;

// O Remotion pode variar pontos invisíveis entre renders iguais: compara com tolerância.
export const PSNR_MINIMO_DB = 60;
export const IMAGEM = 'ensaio_imagem | 3s | imagem="alta.png"';

export function linhaDoTempo(
  cena: string, falas: FalaTimeline[] = [], perfil = 'ensaio_escuro', formato = '16:9',
): TimelineProjeto {
  const roteiro = interpretarRoteiro(`titulo: Quadro\nperfil: ${perfil}\nformato: ${formato}\nfilme_antigo: 0\n== c1 ${cena}\n`);
  const tl = montarTimelineProjeto(roteiro, carregarPerfil(perfil), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [], falas };
}

/** Uma fala desde o começo da cena, com cada palavra no quadro dado. */
export const falaCom = (...pares: [string, number][]): FalaTimeline[] => [{
  id: 'f', arquivo: 'voz.wav', quem: 'narrador', inicio: 0,
  texto: pares.map(([palavra]) => palavra).join(' '),
  duracao: Math.max(...pares.map(([, quadro]) => quadro)) + 2,
  palavras: pares.map(([, quadro]) => [quadro, quadro + 1]),
}];

/** Um quadro em PNG, que sabe desenhar de novo a si mesmo. */
export interface Png extends Buffer, Refazivel<Png> {}

export async function quadro(timeline: TimelineProjeto, frame = timeline.duracao - 1, escala = 0.25): Promise<Png> {
  const inputProps = { timeline, semAudio: true, exibirLegendaReact: false };
  const comum = { serveUrl, inputProps, chromiumOptions, puppeteerInstance: navegador, timeoutInMilliseconds: PRAZO_MS };
  const composition = await esperarPasso('escolher a composição', selectComposition({ ...comum, id: 'projeto2d' }));
  const { buffer } = await esperarPasso('renderizar o quadro', renderStill({ ...comum, composition, frame, scale: escala, imageFormat: 'png' }));
  assert.ok(buffer);
  return Object.assign(buffer, { refazer: () => quadro(timeline, frame, escala) });
}

export function psnr(a: Buffer, b: Buffer): number {
  const [arqA, arqB] = ['a.png', 'b.png'].map((n) => path.join(PASTA_DADOS_TESTE, n));
  writeFileSync(arqA, a);
  writeFileSync(arqB, b);
  const r = spawnSync('ffmpeg', ['-hide_banner', '-i', arqA, '-i', arqB, '-lavfi', 'psnr', '-f', 'null', '-'], {
    encoding: 'utf-8',
  });
  const medida = /PSNR .*average:(inf|[\d.]+)/.exec(r.stderr)?.[1];
  assert.ok(medida, r.stderr);
  return medida === 'inf' ? Infinity : Number(medida);
}

export const assertIguais = async (a: Png | Buffer, b: Png | Buffer, nome = 'quadros'): Promise<void> => {
  // O Chrome às vezes cobre a borda de 1 px de outro jeito na escala 0,25: só falha a diferença que se repete.
  const [x, y] = await repetirSeDiferem<Png>(a, b, (p, q) => psnr(p, q) < PSNR_MINIMO_DB);
  const medida = psnr(x, y);
  assert.ok(medida >= PSNR_MINIMO_DB, `${nome} deviam ser iguais: ${medida} dB`);
};

export const assertDiferentes = (a: Buffer, b: Buffer, nome = 'quadros'): void => {
  const medida = psnr(a, b);
  assert.ok(medida < PSNR_MINIMO_DB, `${nome} deviam diferir: ${medida} dB`);
};

export function lerPixels(png: Buffer): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', '-', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], {
    input: png, maxBuffer: 10 * 1024 * 1024,
  });
  assert.equal(r.status, 0, String(r.stderr));
  return r.stdout;
}

// Cores puras, para o teste saber de que imagem é cada ponto. Os quadrantes: vermelho, verde, azul, amarelo.
function gravarImagensDeCor(pasta: string): void {
  const cores: [string, string, string][] = [
    ['vermelho', 'ff0000', '1200x1000'], ['azul', '0000ff', '1200x1000'], ['claro', 'f0f0f0', '1000x1000'],
    ['verde_alto', '00c800', '300x900'], ['verde_largo', '00c800', '1600x400'], ['marca', '0000ff', '400x400'],
  ];
  for (const [nome, cor, tamanho] of cores) {
    ffmpeg(['-f', 'lavfi', '-i', `color=0x${cor}:s=${tamanho}`, '-frames:v', '1', path.join(pasta, `${nome}.png`)]);
  }
  const fontes = ['ff0000', '00c800', '0000ff', 'ffff00']
    .flatMap((cor) => ['-f', 'lavfi', '-i', `color=0x${cor}:s=800x450`]);
  ffmpeg([...fontes, '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack',
    '-frames:v', '1', path.join(pasta, 'quadrantes.png')]);
}

export type Ponto = { x: number; y: number; r: number; g: number; b: number };
export type Quadro = { pontos: Ponto[]; largura: number; altura: number };

/** Os pontos de um quadro, com x e y em pontos da imagem renderizada (escala 0,25). */
export async function desenharPontos(
  cena: string, frame: number, falas: [string, number][] = [], formato = '16:9',
): Promise<Quadro> {
  const tl = linhaDoTempo(cena, falas.length ? falaCom(...falas) : [], 'ensaio_escuro', formato);
  const rgb = lerPixels(await quadro(tl, frame));
  const [largura, altura] = formato === '16:9' ? [480, 270] : [270, 480];
  assert.equal(rgb.length, largura * altura * 3);
  const pontos = Array.from({ length: largura * altura }, (_, i) => ({
    x: i % largura, y: Math.floor(i / largura), r: rgb[i * 3], g: rgb[i * 3 + 1], b: rgb[i * 3 + 2],
  }));
  return { pontos, largura, altura };
}

// O vermelho das imagens e do risco, ou o vermelho do tema da T12 (#D4695A). A borda colorida
// das letras (laranja, com o azul perto de zero) e o dourado ficam de fora.
export const ehVermelho = (p: Ponto): boolean => (p.r > 220 && p.g < 40 && p.b < 40)
  || (Math.abs(p.r - 212) <= 20 && Math.abs(p.g - 105) <= 20 && Math.abs(p.b - 90) <= 20);
export const ehAzul = (p: Ponto): boolean => p.b > 40 && p.b > p.r + 30 && p.b > p.g + 30;
export const ehVerde = (p: Ponto): boolean => p.g > p.r + 5 && p.g > p.b + 5;
export const ehMarfim = (p: Ponto): boolean => p.r > 170 && p.g > 160 && p.b > 140;
export const fracao = (q: Quadro, cor: (p: Ponto) => boolean): number => q.pontos.filter(cor).length / q.pontos.length;

export function caixa(pontos: Ponto[]): { esquerda: number; direita: number; topo: number; base: number } {
  assert.ok(pontos.length > 0, 'nenhum ponto da cor procurada');
  const [xs, ys] = [pontos.map((p) => p.x), pontos.map((p) => p.y)];
  const menor = (v: number[]) => v.reduce((a, b) => Math.min(a, b));
  const maior = (v: number[]) => v.reduce((a, b) => Math.max(a, b));
  return { esquerda: menor(xs), direita: maior(xs), topo: menor(ys), base: maior(ys) };
}

/** As quatro bordas inteiras do quadro, com os quatro cantos. */
export const borda = (q: Quadro): Ponto[] =>
  q.pontos.filter((p) => p.x === 0 || p.y === 0 || p.x === q.largura - 1 || p.y === q.altura - 1);

/** Abre um navegador e um pacote para o arquivo inteiro. */
export function prepararQuadros(): void {
  before(async () => {
    const intermediarios = path.join(PASTA_DADOS_TESTE, 'quadros');
    mkdirSync(intermediarios, { recursive: true });
    // Imagem em pé, clara e lisa: mais clara que o fundo desfocado, que a cena escurece.
    ffmpeg(['-f', 'lavfi', '-i', 'color=0xF0F0F0:s=300x900', '-frames:v', '1', path.join(PASTA_DADOS_TESTE, 'alta.png')]);
    const publicDir = prepararPublicDirProjeto(linhaDoTempo(IMAGEM), PASTA_DADOS_TESTE, intermediarios);
    gravarImagensDeCor(publicDir);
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
