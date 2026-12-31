// Empacota um componente com dublês e devolve o módulo, para desenhar em texto sem navegador.
import { createRequire } from 'node:module';
import path from 'node:path';
import { build } from 'esbuild';
import { REPOSITORIO } from './anuncio_de_teste.ts';

export const exigir = createRequire(path.join(REPOSITORIO, 'package.json'));

/** `dubles`: o nome do fim do caminho importado e o código que entra no lugar. */
export async function empacotarComDubles<T>(entrada: string, dubles: Record<string, string>): Promise<T> {
  const filtro = new RegExp(`(^|/)(${Object.keys(dubles).map((n) => n.replace('.', '\\.')).join('|')})$`);
  const { outputFiles } = await build({
    entryPoints: [path.join(REPOSITORIO, entrada)],
    write: false, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react/jsx-runtime'],
    plugins: [{
      name: 'dubles',
      setup(b) {
        b.onResolve({ filter: filtro }, (a) => ({ path: filtro.exec(a.path)![2], namespace: 'duble' }));
        b.onLoad({ filter: /.*/, namespace: 'duble' }, (a) => ({ contents: dubles[a.path], resolveDir: REPOSITORIO }));
      },
    }],
  });
  // O react do pacote é o mesmo do desenho: o require parte do repositório.
  const modulo = { exports: {} as T };
  new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, exigir);
  return modulo.exports;
}

// Os dublês que as cenas do lançamento pedem: o quadro 75 de 150, com o tema de `globalThis.tema`.
export const DUBLES_DO_LANCAMENTO: Record<string, string> = {
  remotion: `import { createElement } from 'react';
export const useCurrentFrame = () => 75;
export const useVideoConfig = () => ({ width: 1080, height: 1920, fps: 30, durationInFrames: 150 });
export const AbsoluteFill = ({ children, style }) => createElement('div', { style }, children);
export const interpolate = (v, [a, b], [c, d]) => c + (d - c) * Math.min(1, Math.max(0, (v - a) / (b - a)));
export const spring = () => 1;
export const random = () => 0.5;
export const Easing = new Proxy({}, { get: () => () => (t) => t });`,
  'params.ts': `export const useTemaPerfil = () => globalThis.tema;
export const useLegendas = () => false;
export const txt = (p, k, padrao = '') => (typeof p[k] === 'string' ? p[k] : padrao);`,
  'fonte_pronta.ts': 'export const useFontePronta = () => true;',
  'faixa.tsx': 'export const Faixa = () => null;',
};
