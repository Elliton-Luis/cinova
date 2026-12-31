// Desenha com o Remotion de verdade a timeline que a folha pediu e compara dois quadros dela.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after } from 'node:test';
// Importado aqui, antes de qualquer dublê: o apoio desenha com o Remotion de verdade.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { tolerarCacheDisputado } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';
import { escolherGl } from '../engine/ambiente/video.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { psnr, PSNR_MINIMO_DB, type Png } from './quadro_de_teste.ts';
import { repetirSeDiferem } from './repetir_quadro_de_teste.ts';
import { servir } from './servidor_de_teste.ts';

export async function prepararQuadrosDaTimeline(timeline: TimelineProjeto) {
  const intermediarios = path.join(PASTA_DADOS_TESTE, 'quadros_da_folha');
  mkdirSync(intermediarios, { recursive: true });
  const publicDir = prepararPublicDirProjeto(timeline, PASTA_DADOS_TESTE, intermediarios);
  const pacote = await esperarPasso('empacotar os arquivos do vídeo', bundle({ entryPoint: path.join(DIR_ENGINE, 'video/entrada_render.tsx'), publicDir, webpackOverride: tolerarCacheDisputado }));
  const servidor = await servir(pacote);
  const chromiumOptions = { gl: escolherGl() };
  const navegador = await esperarPasso('abrir o navegador', openBrowser('chrome', { chromiumOptions, browserExecutable: process.env.HS_CHROME || undefined }));
  after(async () => {
    await navegador.close({ silent: true });
    await servidor.fechar();
    rmSync(pacote, { recursive: true, force: true });
  });
  const comum = {
    serveUrl: servidor.url, inputProps: { timeline, semAudio: true, exibirLegendaReact: false }, chromiumOptions,
    puppeteerInstance: navegador, timeoutInMilliseconds: 60_000,
  };
  const composition = await esperarPasso('escolher a composição', selectComposition({ ...comum, id: 'projeto2d' }));
  const quadro = async (frame: number): Promise<Png> => {
    const { buffer } = await esperarPasso('renderizar o quadro', renderStill({ ...comum, composition, frame, scale: 0.25, imageFormat: 'png' }));
    return Object.assign(buffer!, { refazer: () => quadro(frame) });
  };
  const medir = async (a: number, b: number) => psnr(await quadro(a), await quadro(b));
  return {
    assertMesmaTela: async (a: number, b: number) => {
      const [x, y] = await repetirSeDiferem(await quadro(a), await quadro(b), (p, q) => psnr(p, q) < PSNR_MINIMO_DB);
      const db = psnr(x, y);
      assert.ok(db >= PSNR_MINIMO_DB, `quadros ${a} e ${b} deviam ser iguais: ${db} dB`);
    },
    assertTelaDiferente: async (a: number, b: number) => {
      const db = await medir(a, b);
      assert.ok(db < PSNR_MINIMO_DB, `quadros ${a} e ${b} deviam diferir: ${db} dB`);
    },
  };
}
