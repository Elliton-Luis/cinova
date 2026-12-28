// Dublê do Remotion para a folha rápida: cada pedido vai para HS_LOG_DE_RENDER e cada quadro é uma cor lisa,
// uma por cena. O FFmpeg continua real.
import { registerHooks } from 'node:module';
import { CORES } from './folha_cores_de_teste.ts';

const RENDERIZADOR = `
  import { spawnSync } from 'node:child_process';
  import { appendFileSync, writeFileSync } from 'node:fs';
  import { CORES } from 'folha:cores';
  const anotar = (tipo, dados = {}) =>
    appendFileSync(process.env.HS_LOG_DE_RENDER, JSON.stringify({ tipo, ...dados }) + '\\n');
  const gravar = (args) => {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args], { maxBuffer: 1 << 24 });
    if (r.status !== 0) throw new Error(String(r.stderr));
    return r.stdout;
  };
  export const ensureBrowser = async () => {};
  export const openBrowser = async () => { anotar('navegador'); return { close: async () => {} }; };
  export const selectComposition = async ({ inputProps }) => {
    const { formato, duracao } = inputProps.timeline;
    return { id: 'projeto2d', width: formato.largura, height: formato.altura, fps: formato.fps,
      durationInFrames: duracao, props: inputProps };
  };
  export const renderStill = async ({ inputProps, frame = 0, output, imageFormat = 'png' }) => {
    const { cenas } = inputProps.timeline;
    const i = cenas.findLastIndex((c) => frame >= c.inicio);
    anotar('quadro', { frame, cena: cenas[i].id, timeline: inputProps.timeline,
      legenda: Boolean(inputProps.exibirLegendaReact) });
    // HS_QUADRO_QUEBRADO="<cena>:lixo|nada" estraga o quadro de uma cena.
    const [quebrada, defeito] = (process.env.HS_QUADRO_QUEBRADO ?? '').split(':');
    if (quebrada === cenas[i].id) {
      if (defeito === 'nada') return { buffer: null };
      if (output) writeFileSync(output, 'lixo');
      return { buffer: output ? null : Buffer.from('lixo') };
    }
    const fonte = ['-f', 'lavfi', '-i', 'color=0x' + CORES[i % CORES.length] + ':s=192x108', '-frames:v', '1'];
    if (output) { gravar([...fonte, output]); return { buffer: null }; }
    const codec = imageFormat === 'jpeg' ? 'mjpeg' : 'png';
    return { buffer: gravar([...fonte, '-f', 'image2pipe', '-c:v', codec, '-']) };
  };
  export const renderMedia = async ({ inputProps, outputLocation, frameRange, scale }) => {
    anotar('clipe');
    const f = inputProps.timeline.formato;
    gravar(['-f', 'lavfi', '-i', 'color=black:s=' + f.largura * scale + 'x' + f.altura * scale + ':r=' + f.fps,
      '-frames:v', String(frameRange[1] - frameRange[0] + 1), '-c:v', 'libx264', '-preset', 'ultrafast', outputLocation]);
  };`;

const DUBLES: Record<string, string> = {
  'folha:cores': `export const CORES = ${JSON.stringify(CORES)};`,
  'folha:@remotion/bundler': `
    import { mkdtempSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    export const bundle = async () => mkdtempSync(tmpdir() + '/cinova_bundle_');`,
  'folha:@remotion/renderer': RENDERIZADOR,
};

registerHooks({
  resolve: (nome, contexto, proximo) => {
    const url = nome.startsWith('folha:') ? nome : `folha:${nome}`;
    return url in DUBLES ? { url, shortCircuit: true } : proximo(nome, contexto);
  },
  load: (url, contexto, proximo) =>
    url in DUBLES ? { format: 'module', source: DUBLES[url], shortCircuit: true } : proximo(url, contexto),
});
