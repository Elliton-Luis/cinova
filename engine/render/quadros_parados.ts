// Quadros parados do Remotion, num só navegador.
import { rmSync } from 'node:fs';
import { escolherGl } from '../ambiente/video.ts';
import { servirPacote, type ServidorDoPacote } from './servidor_do_pacote.ts';

const PRAZO_DO_NAVEGADOR_MS = 120_000;
const QUALIDADE_DO_JPEG = 92;

export type QuadroParado = { inputProps: Record<string, unknown>; saida: string; quadro?: number };

export type OpcoesDosQuadros = {
  entrada: string; // ponto de entrada do pacote Remotion
  composicao: string;
  publicDir: string;
  quadros: QuadroParado[];
  escala?: number;
};

export async function renderizarQuadrosParados({ entrada, composicao, publicDir, quadros, escala }: OpcoesDosQuadros): Promise<void> {
  const { bundle } = await import('@remotion/bundler');
  const { openBrowser, renderStill, selectComposition } = await import('@remotion/renderer');
  const pacote = await bundle({ entryPoint: entrada, publicDir });
  const chromiumOptions = { gl: escolherGl() };
  const browserExecutable = process.env.HS_CHROME || undefined;
  let servidor: ServidorDoPacote | undefined;
  let navegador: Awaited<ReturnType<typeof openBrowser>> | undefined;
  try {
    servidor = await servirPacote(pacote);
    navegador = await openBrowser('chrome', { chromiumOptions, browserExecutable });
    // Quadros com os mesmos dados usam a mesma composição: pedir de novo custa uma página inteira.
    const composicoes = new Map<Record<string, unknown>, Awaited<ReturnType<typeof selectComposition>>>();
    for (const { inputProps, saida, quadro = 0 } of quadros) {
      const comum = {
        serveUrl: servidor.url,
        inputProps,
        chromiumOptions,
        puppeteerInstance: navegador,
        timeoutInMilliseconds: PRAZO_DO_NAVEGADOR_MS,
      };
      const composition = composicoes.get(inputProps) ?? (await selectComposition({ ...comum, id: composicao }));
      composicoes.set(inputProps, composition);
      await renderStill({ ...comum, composition, output: saida, frame: quadro, scale: escala, imageFormat: 'jpeg', jpegQuality: QUALIDADE_DO_JPEG });
    }
  } finally {
    await navegador?.close({ silent: true });
    await servidor?.fechar();
    rmSync(pacote, { recursive: true, force: true });
  }
}
