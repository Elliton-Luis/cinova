// Um servidor local do pacote para o render inteiro. Com uma pasta como `serveUrl`, o Remotion abre e fecha um
// servidor a cada segmento, e o navegador reaproveita a conexão já morta: a imagem ou a fonte não chega.
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import path from 'node:path';

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json',
  '.map': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.webp': 'image/webp', '.gif': 'image/gif', '.svg': 'image/svg+xml', '.ttf': 'font/ttf', '.woff2': 'font/woff2',
};

export type ServidorDoPacote = { url: string; fechar: () => Promise<void> };

// Um endereço como `/%ZZ` não pode derrubar o processo do render.
function lerNome(url: string): string | null {
  try {
    return decodeURIComponent(new URL(url, 'http://localhost').pathname);
  } catch {
    return null;
  }
}

export async function servirPacote(pasta: string): Promise<ServidorDoPacote> {
  const raiz = path.resolve(pasta);
  const servidor = createServer((pedido, resposta) => {
    const nome = lerNome(pedido.url ?? '/');
    if (nome === null) { resposta.writeHead(400).end(); return; }
    const arquivo = path.join(raiz, nome === '/' ? 'index.html' : nome);
    if (!arquivo.startsWith(raiz + path.sep)) { resposta.writeHead(403).end(); return; }
    readFile(arquivo).then(
      (dados) => {
        resposta.writeHead(200, {
          'Content-Type': TIPOS[path.extname(arquivo).toLowerCase()] ?? 'application/octet-stream',
          'Content-Length': dados.length,
        });
        resposta.end(dados);
      },
      () => resposta.writeHead(404).end(),
    );
  });
  // Sem prazo de ociosidade: o servidor não fecha uma conexão que o navegador ainda vai reusar.
  servidor.keepAliveTimeout = 0;
  await new Promise<void>((pronto, falhou) => {
    servidor.once('error', falhou);
    servidor.listen(0, '127.0.0.1', pronto);
  });
  const { port } = servidor.address() as { port: number };
  return {
    url: `http://127.0.0.1:${port}/index.html`,
    fechar: () => new Promise((fim) => { servidor.closeAllConnections(); servidor.close(() => fim()); }),
  };
}
