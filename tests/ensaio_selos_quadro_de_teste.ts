// Quadros de verdade com selos: as imagens entram no pacote antes de ele ser montado, e as cores dizem quem é quem.
import { PASTA_DADOS_TESTE, FPS, ffmpeg, montar, noAcervo, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { lerPixels, prepararQuadros, quadro } from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { before } from 'node:test';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';

export { FPS };
export type Cor = 'magenta' | 'ciano' | 'verde';
export type Ponto = { x: number; y: number };
export type Caixa = { x0: number; x1: number; y0: number; y1: number };

/** Print magenta com um quadrado verde em cada canto: canto sumido é imagem cortada. */
export function gravarPrint(nome: string, largura: number, altura: number): string {
  const lado = Math.round(altura * 0.12);
  const cantos = [[0, 0], [largura - lado, 0], [0, altura - lado], [largura - lado, altura - lado]]
    .map(([x, y]) => `drawbox=x=${x}:y=${y}:w=${lado}:h=${lado}:color=0x00FF00:t=fill`).join(',');
  const destino = noAcervo('originais', 'selos', `${nome}.png`);
  mkdirSync(path.dirname(destino), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', `color=0xFF00FF:s=${largura}x${altura}`, '-vf', `format=rgb24,${cantos}`, '-frames:v', '1', destino]);
  return `originais/selos/${nome}.png`;
}

export function prepararQuadrosComSelos(cenas: CenaDeSelo[]): void {
  before(() => {
    const intermediarios = path.join(PASTA_DADOS_TESTE, 'quadros');
    mkdirSync(intermediarios, { recursive: true });
    prepararPublicDirProjeto(montar(cenas), PASTA_DADOS_TESTE, intermediarios);
  });
  prepararQuadros();
}

type Desenho = { rgb: Buffer; largura: number; altura: number; pontos: (cor: Cor) => Ponto[]; refazer?: () => Promise<Desenho> };

export async function desenhar(cena: CenaDeSelo, frame: number, formato = '16:9', escala = 0.25): Promise<Desenho> {
  const rgb = lerPixels(await quadro(montar([cena], { formato, cabecalho: ['filme_antigo: 0'] }), frame, escala));
  const [largura, altura] = (formato === '16:9' ? [1920, 1080] : [1080, 1920]).map((lado) => lado * escala);
  assert.equal(rgb.length, largura * altura * 3);
  const testes: Record<Cor, (r: number, g: number, b: number) => boolean> = {
    magenta: (r, g, b) => r > 170 && g < 90 && b > 170,
    ciano: (r, g, b) => r < 90 && g > 170 && b > 170,
    verde: (r, g, b) => r < 90 && g > 170 && b < 90,
  };
  const pontos = (cor: Cor): Ponto[] => Array.from({ length: largura * altura }, (_, i) => i)
    .filter((i) => testes[cor](rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]))
    .map((i) => ({ x: i % largura, y: Math.floor(i / largura) }));
  const refazer = () => desenhar(cena, frame, formato, escala);
  return { rgb, largura, altura, pontos, refazer };
}

export function caixaDe(pontos: Ponto[]): Caixa {
  assert.ok(pontos.length > 0, 'o selo nao aparece no quadro');
  // Sem `Math.min(...lista)`: no tamanho do vídeo há pontos demais para a pilha.
  return pontos.reduce((c, p) => ({
    x0: Math.min(c.x0, p.x), x1: Math.max(c.x1, p.x), y0: Math.min(c.y0, p.y), y1: Math.max(c.y1, p.y),
  }), { x0: Infinity, x1: -Infinity, y0: Infinity, y1: -Infinity });
}

export const centro = (pontos: Ponto[]): Ponto => ({
  x: pontos.reduce((s, p) => s + p.x, 0) / pontos.length,
  y: pontos.reduce((s, p) => s + p.y, 0) / pontos.length,
});

export const cruzam = (a: Caixa, b: Caixa): boolean => a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
