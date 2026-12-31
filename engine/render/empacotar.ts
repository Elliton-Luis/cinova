// Empacota o ponto de entrada do Remotion.
// Defeito do webpack 5.105.0: se o `rename` final do índice do cache falhar (outro processo gravou o mesmo cache),
// o `bundle()` nunca termina. A fila do Node esvazia e o processo sai no meio do render.
import type { WebpackOverrideFn } from '@remotion/bundler';

type Fim = (erro: NodeJS.ErrnoException | null) => void;
type Disco = { rename: (de: string, para: string, fim: Fim) => void };

// Sem o índice novo, o próximo processo só monta o cache de novo: o erro pode ser ignorado.
const tolerarFalhaNoIndiceDoCache = {
  apply(compiler: { intermediateFileSystem: unknown }): void {
    const disco = compiler.intermediateFileSystem as Disco;
    compiler.intermediateFileSystem = Object.assign(Object.create(disco), {
      rename: (de: string, para: string, fim: Fim) =>
        disco.rename(de, para, (erro) => fim(para.endsWith('index.pack') ? null : erro)),
    });
  },
};

// Separado para quem precisa chamar o seu próprio `bundle`: os apoios de teste, que não podem receber o dublê.
export const tolerarCacheDisputado: WebpackOverrideFn = (config) =>
  ({ ...config, plugins: [...(config.plugins ?? []), tolerarFalhaNoIndiceDoCache] });

export async function empacotar({ entryPoint, publicDir }: { entryPoint: string; publicDir?: string }): Promise<string> {
  // Importado só aqui: os pacotes do Remotion demoram a carregar.
  const { bundle } = await import('@remotion/bundler');
  return bundle({
    entryPoint,
    publicDir,
    webpackOverride: tolerarCacheDisputado,
  });
}
