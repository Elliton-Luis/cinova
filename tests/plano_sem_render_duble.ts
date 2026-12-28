// Dublê do Remotion para o `plano`: qualquer uso do navegador ou do pacote vira erro.
import { registerHooks } from 'node:module';

const PROIBIDO = "() => { throw new Error('o plano chamou o Remotion'); }";
const DUBLES: Record<string, string> = {
  '@remotion/bundler': `export const bundle = ${PROIBIDO};`,
  '@remotion/renderer': ['ensureBrowser', 'openBrowser', 'selectComposition', 'renderMedia', 'renderStill', 'renderFrames']
    .map((nome) => `export const ${nome} = ${PROIBIDO};`).join('\n'),
};

registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `proibido:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('proibido:')
      ? { format: 'module', source: DUBLES[url.slice('proibido:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
