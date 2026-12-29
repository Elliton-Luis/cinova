// Dublê do Remotion: cada quadro parado é a cópia do JPEG de HS_QUADRO_FIXO. O FFmpeg continua real.
import { registerHooks } from 'node:module';

const DUBLES: Record<string, string> = {
  '@remotion/bundler': `
    import { mkdtempSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    export const bundle = async () => mkdtempSync(tmpdir() + '/cinova_bundle_');`,
  '@remotion/renderer': `
    import { copyFileSync } from 'node:fs';
    export const ensureBrowser = async () => {};
    export const openBrowser = async () => ({ close: async () => {} });
    export const selectComposition = async () => ({});
    export const renderStill = async ({ output }) => { copyFileSync(process.env.HS_QUADRO_FIXO, output); return { buffer: null }; };`,
};

registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `fixo:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('fixo:')
      ? { format: 'module', source: DUBLES[url.slice('fixo:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
