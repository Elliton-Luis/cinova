// Um servidor do pacote do Remotion para o arquivo de teste inteiro. Com uma pasta como serveUrl, o Remotion
// abre e derruba um servidor na mesma porta a cada quadro, e o navegador reaproveita a conexão já morta.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.map': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml',
  '.ttf': 'font/ttf', '.woff2': 'font/woff2', '.wav': 'audio/wav', '.mp3': 'audio/mpeg',
};

/** O defeito a provocar num pedido: derrubar a conexão, responder 404 ou atrasar em milissegundos. */
export type Interferir = (nome: string) => 'derrubar' | 'ausente' | number | undefined;

export async function servir(
  pasta: string, interferir: Interferir = () => undefined,
): Promise<{ url: string; fechar: () => Promise<void> }> {
  const servidor = createServer((pedido, resposta) => {
    const nome = decodeURIComponent(new URL(pedido.url ?? '/', 'http://x').pathname);
    const arquivo = path.join(pasta, nome === '/' ? 'index.html' : nome);
    const defeito = interferir(nome);
    if (defeito === 'derrubar') { pedido.socket.destroy(); return; }
    if (defeito === 'ausente') { resposta.writeHead(404).end(); return; }
    const ler = new Promise((r) => setTimeout(r, defeito ?? 0)).then(() => readFile(arquivo));
    ler.then(
      (dados) => {
        resposta.writeHead(200, {
          'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream',
          'Content-Length': dados.length, 'Access-Control-Allow-Origin': '*',
        });
        resposta.end(dados);
      },
      () => resposta.writeHead(404).end(),
    );
  });
  await new Promise<void>((pronto) => servidor.listen(0, '127.0.0.1', pronto));
  const { port } = servidor.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}/index.html`,
    fechar: () => new Promise((fim) => { servidor.closeAllConnections(); servidor.close(() => fim()); }),
  };
}
