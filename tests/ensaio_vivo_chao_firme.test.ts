// T51 comp. 6: o recorte do chao_cai é desenhado no mesmo lugar em todos os quadros. Sem navegador.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import path from 'node:path';
import { test } from 'node:test';
import { build } from 'esbuild';
import React from 'react';
import { REPOSITORIO } from './anuncio_de_teste.ts';

const exigir = createRequire(path.join(REPOSITORIO, 'package.json'));
const { renderToStaticMarkup } = exigir('react-dom/server') as { renderToStaticMarkup: (e: React.ReactElement) => string };

// O componente roda com dublês: o quadro vem do teste, e a pintura vira um <img> com o estilo pedido.
const DUBLES: Record<string, string> = {
  remotion: `export const useCurrentFrame = () => globalThis.quadro;
export const random = () => 0.5;
export const interpolate = (v, [a, b], [c, d]) => c + (d - c) * Math.min(1, Math.max(0, (v - a) / (b - a)));`,
  './palco.tsx': `import { createElement } from 'react';
export const Pintura = ({ src, style }) => createElement('img', { src, style });`,
  './cacos.tsx': 'export const Cacos = () => null;',
  './particulas.tsx': 'export const Poeira = () => null;',
};

async function carregarChaoCai(): Promise<React.FC<Record<string, unknown>>> {
  const { outputFiles } = await build({
    entryPoints: [path.join(REPOSITORIO, 'perfis', 'ensaio_vivo', 'cenas', 'chao_cai.tsx')],
    write: false, bundle: true, format: 'cjs', platform: 'node', jsx: 'automatic', external: ['react', 'react/jsx-runtime'],
    nodePaths: [path.join(REPOSITORIO, 'node_modules')],
    plugins: [{
      name: 'dubles',
      setup(b) {
        b.onResolve({ filter: /^(remotion|\.\/(palco|cacos|particulas)\.tsx)$/ }, (a) => ({ path: a.path, namespace: 'duble' }));
        b.onLoad({ filter: /.*/, namespace: 'duble' }, (a) => ({ contents: DUBLES[a.path], resolveDir: REPOSITORIO }));
      },
    }],
  });
  // O react do pacote é o mesmo do desenho: o require parte do repositório.
  const modulo = { exports: {} as { ChaoCai: React.FC<Record<string, unknown>> } };
  new Function('module', 'exports', 'require', outputFiles[0].text)(modulo, modulo.exports, exigir);
  return modulo.exports.ChaoCai;
}

test('T51 comp. 6: o recorte do chao_cai nao sobe nem desce', async () => {
  const ChaoCai = await carregarChaoCai();
  const estilos = new Set<string>();
  for (let quadro = 0; quadro < 180; quadro++) {
    Object.assign(globalThis, { quadro });
    const html = renderToStaticMarkup(React.createElement(ChaoCai,
      { src: 'obra.png', fundo: 'fundo.png', recorte: 'figura.png', altura: 1080, horizonte: 0.6, quando: 30, duracao: 180 }));
    const figura = html.match(/<img src="figura\.png"[^>]*>/);
    assert.ok(figura, `quadro ${quadro}: sem o recorte`);
    estilos.add(figura[0].replace(/translate\w*\(0(px)?(, ?0(px)?)?\)/, '').replace(/transform:;?/, '').replace(/ style=";?"/, ''));
  }

  assert.equal(estilos.size, 1, `o recorte muda de lugar: ${[...estilos].slice(0, 3).join(' ')}`);
});
