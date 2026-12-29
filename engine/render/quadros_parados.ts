// Quadros parados do Remotion, num só navegador. Se ele cair, mais uma vez com um novo.
import { rmSync } from 'node:fs';
import { escolherGl } from '../ambiente/video.ts';
import { fecharNavegador, NavegadorCaiu, traduzirQueda, vigiarNavegador } from './queda_do_navegador.ts';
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

type PedidoAoNavegador = Pick<OpcoesDosQuadros, 'composicao' | 'quadros' | 'escala'> & { serveUrl: string };

async function renderizarNumNavegadorNovo({ serveUrl, composicao, quadros, escala }: PedidoAoNavegador): Promise<void> {
  const { openBrowser, renderStill, selectComposition } = await import('@remotion/renderer');
  const chromiumOptions = { gl: escolherGl() };
  const browserExecutable = process.env.HS_CHROME || undefined;
  const navegador = await openBrowser('chrome', { chromiumOptions, browserExecutable }).catch((erro) => {
    throw traduzirQueda(erro);
  });
  try {
    const vigiar = vigiarNavegador(navegador);
    // Quadros com os mesmos dados usam a mesma composição: pedir de novo custa uma página inteira.
    const composicoes = new Map<Record<string, unknown>, Awaited<ReturnType<typeof selectComposition>>>();
    for (const { inputProps, saida, quadro = 0 } of quadros) {
      const comum = {
        serveUrl,
        inputProps,
        chromiumOptions,
        puppeteerInstance: navegador,
        timeoutInMilliseconds: PRAZO_DO_NAVEGADOR_MS,
      };
      const composition = composicoes.get(inputProps) ?? (await vigiar(selectComposition({ ...comum, id: composicao })));
      composicoes.set(inputProps, composition);
      await vigiar(renderStill({ ...comum, composition, output: saida, frame: quadro, scale: escala, imageFormat: 'jpeg', jpegQuality: QUALIDADE_DO_JPEG }));
    }
  } finally {
    await fecharNavegador(navegador);
  }
}

export async function renderizarQuadrosParados({ entrada, publicDir, ...pedido }: OpcoesDosQuadros): Promise<void> {
  const { bundle } = await import('@remotion/bundler');
  const pacote = await bundle({ entryPoint: entrada, publicDir });
  let servidor: ServidorDoPacote | undefined;
  try {
    servidor = await servirPacote(pacote);
    const aoNavegador = { ...pedido, serveUrl: servidor.url };
    await renderizarNumNavegadorNovo(aoNavegador).catch((erro) => {
      // Só a queda tenta de novo: os outros erros dariam a mesma resposta.
      if (!(erro instanceof NavegadorCaiu)) throw erro;
      return renderizarNumNavegadorNovo(aoNavegador);
    });
  } finally {
    await servidor?.fechar();
    rmSync(pacote, { recursive: true, force: true });
  }
}
