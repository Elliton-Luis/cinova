// Dublê do Remotion da T37, com queda de navegador. O navegador é a classe real `HeadlessBrowser` sobre a
// `Connection` e o `NodeWebSocketTransport` reais; só o WebSocket é falso. A queda emite 'close' nele.
//   HS_LOG_DO_NAVEGADOR    arquivo que recebe um evento por linha
//   HS_NAVEGADOR_CAI       números dos navegadores que caem, na ordem de abertura ("1" ou "1,2")
//   HS_NAVEGADOR_CAI_EM    em qual quadro daquele navegador a queda acontece (padrão 1)
//   HS_NAVEGADOR_COMO      "pendura" (a promessa nunca acaba) ou "rejeita" (erro "Target closed")
//   HS_ERRO_DE_RENDER      "imagem" ou "composicao": erro que não vem do navegador
//   HS_PACOTE_PENDURA      o pacote nunca fica pronto e nada fica na fila
//   HS_CLIPE_CURTO         os clipes saem com 1 quadro: a qualidade reprova a duração
import { createRequire, registerHooks } from 'node:module';
import path from 'node:path';

const exigir = createRequire(import.meta.url);
const daLib = (nome: string) => exigir(path.resolve(import.meta.dirname, '../node_modules/@remotion/renderer/dist/browser', nome));
(globalThis as Record<string, unknown>).navegadorDaLib = {
  HeadlessBrowser: daLib('Browser.js').HeadlessBrowser,
  Connection: daLib('Connection.js').Connection,
  NodeWebSocketTransport: daLib('NodeWebSocketTransport.js').NodeWebSocketTransport,
};

const RENDERIZADOR = `
  import { spawnSync } from 'node:child_process';
  import { appendFileSync } from 'node:fs';
  const { HeadlessBrowser, Connection, NodeWebSocketTransport } = globalThis.navegadorDaLib;
  const anotar = (tipo, navegador) => {
    const arquivo = process.env.HS_LOG_DO_NAVEGADOR;
    if (arquivo) appendFileSync(arquivo, tipo + ' ' + navegador + '\\n');
  };
  let abertos = 0;
  export const ensureBrowser = async () => {};
  export const openBrowser = async () => {
    const numero = ++abertos;
    // WebSocket falso: responde a todo comando e, como o real, avisa o fim pelo evento 'close'.
    const websocket = new EventTarget();
    websocket.send = (texto) => {
      const { id } = JSON.parse(texto);
      setImmediate(() => websocket.dispatchEvent(
        new MessageEvent('message', { data: JSON.stringify({ id, result: {} }) })));
    };
    websocket.close = () => websocket.dispatchEvent(new Event('close'));
    websocket._socket = { ref: () => {}, unref: () => {} };
    const transporte = new NodeWebSocketTransport(websocket);
    const connection = new Connection(transporte);
    let fechado = false;
    const runner = {
      connection,
      listeners: [],
      deleteBrowserCaches: () => {},
      forgetEventLoop: () => {},
      rememberEventLoop: () => {},
      closeProcess: async () => {
        if (!fechado) anotar('fecha', numero);
        fechado = true;
      },
    };
    const navegador = new HeadlessBrowser({ connection, runner, defaultViewport: { width: 1280, height: 720 } });
    Object.assign(navegador, { numero, quadros: 0, cair: () => websocket.close() });
    anotar('abre', numero);
    return navegador;
  };
  const cairSePedido = (navegador) => {
    navegador.quadros += 1;
    const caem = (process.env.HS_NAVEGADOR_CAI ?? '').split(',').map(Number);
    if (!caem.includes(navegador.numero)) return null;
    if (navegador.quadros !== Number(process.env.HS_NAVEGADOR_CAI_EM ?? 1)) return null;
    return new Promise((_, rejeitar) => setTimeout(() => {
      anotar('caiu', navegador.numero);
      navegador.cair();
      if (process.env.HS_NAVEGADOR_COMO === 'rejeita') {
        rejeitar(new Error('Protocol error (Runtime.callFunctionOn): Target closed.'));
      }
    }, 100));
  };
  export const selectComposition = async ({ inputProps }) => {
    if (process.env.HS_ERRO_DE_RENDER === 'composicao') throw new Error('Could not find composition with ID projeto2d');
    const t = inputProps.timeline;
    return { id: 'projeto2d', width: t?.formato.largura ?? 1280, height: t?.formato.altura ?? 720,
      fps: t?.formato.fps ?? 30, durationInFrames: t?.duracao ?? 1, props: inputProps };
  };
  const gravar = (args) => {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-y', ...args]);
    if (r.status !== 0) throw new Error(String(r.stderr));
  };
  export const renderStill = async ({ puppeteerInstance, inputProps, output }) => {
    anotar('quadro', puppeteerInstance.numero);
    if (process.env.HS_ERRO_DE_RENDER === 'imagem') throw new Error('Error loading image with src: sumiu.png');
    await cairSePedido(puppeteerInstance);
    const tamanho = inputProps.timeline ? '192x108' : '1280x720';
    gravar(['-f', 'lavfi', '-i', 'color=gray:s=' + tamanho, '-frames:v', '1', output]);
    return { buffer: null };
  };
  export const renderMedia = async ({ puppeteerInstance, inputProps, outputLocation, frameRange, scale }) => {
    anotar('clipe', puppeteerInstance.numero);
    await cairSePedido(puppeteerInstance);
    const f = inputProps.timeline.formato;
    gravar(['-f', 'lavfi', '-i', 'color=black:s=' + f.largura * scale + 'x' + f.altura * scale + ':r=' + f.fps,
      '-frames:v', String(process.env.HS_CLIPE_CURTO ? 1 : frameRange[1] - frameRange[0] + 1), '-c:v', 'libx264', '-preset', 'ultrafast', outputLocation]);
  };`;

const DUBLES: Record<string, string> = {
  '@remotion/bundler': `
    import { mkdtempSync } from 'node:fs';
    import { tmpdir } from 'node:os';
    export const bundle = () => process.env.HS_PACOTE_PENDURA
      ? new Promise(() => {})
      : Promise.resolve(mkdtempSync(tmpdir() + '/cinova_bundle_'));`,
  '@remotion/renderer': RENDERIZADOR,
};

registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `queda:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('queda:')
      ? { format: 'module', source: DUBLES[url.slice('queda:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
