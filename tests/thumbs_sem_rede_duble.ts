// Para `NODE_OPTIONS=--import`: barra e anota toda conexão para fora da máquina (o Remotion usa só a local).
import { appendFileSync } from 'node:fs';
import net from 'node:net';
import path from 'node:path';

const LOCAL = /^(localhost|127\.|::1$|::$|0\.0\.0\.0$)/;
const registro = path.join(process.env.HS_RAIZ_DADOS ?? '.', 'rede.log');
const anotar = (destino: string) => appendFileSync(registro, `${destino}\n`);

const conectar = net.Socket.prototype.connect;
net.Socket.prototype.connect = function (this: net.Socket, ...args: unknown[]) {
  const primeiro = Array.isArray(args[0]) ? args[0][0] : args[0];
  const destino = typeof primeiro === 'object' && primeiro ? (primeiro as { host?: string; path?: string }) : undefined;
  const host = destino ? destino.host : typeof args[1] === 'string' ? args[1] : undefined;
  if (host && !destino?.path && !LOCAL.test(host)) {
    anotar(host);
    throw new Error(`rede barrada no teste: ${host}`);
  }
  return (conectar as (...a: unknown[]) => net.Socket).apply(this, args);
} as typeof net.Socket.prototype.connect;

const buscar = globalThis.fetch;
globalThis.fetch = async (entrada, opcoes) => {
  const url = new URL(entrada instanceof Request ? entrada.url : String(entrada));
  if (url.protocol.startsWith('http') && !LOCAL.test(url.hostname.replace(/[[\]]/g, ''))) {
    anotar(url.hostname);
    throw new Error(`rede barrada no teste: ${url.hostname}`);
  }
  return buscar(entrada, opcoes);
};
