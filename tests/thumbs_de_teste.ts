// Apoio dos testes da T28: roda `cli thumbs` numa raiz de dados isolada e mede os JPEG gravados.
// O ambiente isolado precisa ser o primeiro import.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho, copiar } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

export { PASTA_DADOS_TESTE, ffmpeg };
export const REPOSITORIO = path.resolve(import.meta.dirname, '..');
export const noAcervo = (...partes: string[]): string => path.join(PASTA_DADOS_TESTE, ...partes);

copiar(path.join(REPOSITORIO, 'assets', 'papelaria'), noAcervo('assets', 'papelaria'));

/** Grava uma obra em assets/imagens a partir de um filtro lavfi e devolve o caminho do thumbs.txt. */
export function gravarObra(nome: string, lavfi: string, filtro?: string): string {
  const destino = noAcervo('assets', 'imagens', `${nome}.png`);
  ffmpeg(['-f', 'lavfi', '-i', lavfi, ...(filtro ? ['-vf', filtro] : []), '-frames:v', '1', destino]);
  return `assets/imagens/${nome}.png`;
}
export const corLisa = (nome: string, cor: string): string => gravarObra(nome, `color=${cor}:s=1280x720`);

/** Selo de carta de mentira: um logo ciano no acervo isolado. */
export function gravarLogo(): void {
  mkdirSync(noAcervo('assets', 'logos'), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'color=0x00FFFF:s=256x256', '-frames:v', '1', noAcervo('assets', 'logos', 'netflix.png')]);
  writeFileSync(noAcervo('assets', 'logos', 'origens.json'), JSON.stringify({ netflix: { origem: 'teste', colecao: 'teste' } }));
}

/** `== n estilo | params` */
export const opcao = (numero: number, estilo: string, params: string): string => `== ${numero} ${estilo} | ${params}`;

export type Rodada = { status: number | null; saida: string };

// Quando o prazo acaba, a falha é do teste, nunca uma saída do produto.
const PRAZO_DO_COMANDO_S = 400;

export function rodarCli(args: string[], o: { raiz?: string; env?: NodeJS.ProcessEnv; duble?: string[] } = {}): Promise<Rodada> {
  const env = o.env ?? ambienteDoFilho({ HS_CODIFICADOR: 'cpu' });
  delete env.PEXELS_API_KEY;
  if (o.duble?.length) {
    env.NODE_OPTIONS = o.duble.map((n) => `--import=${pathToFileURL(path.join(import.meta.dirname, n)).href}`).join(' ');
  }
  return new Promise((resolve, reject) => {
    const filho = spawn(process.execPath, ['cabine/cli.ts', ...args], { cwd: o.raiz ?? REPOSITORIO, env, timeout: PRAZO_DO_COMANDO_S * 1000 });
    let saida = '';
    filho.stdout.on('data', (d) => (saida += d));
    filho.stderr.on('data', (d) => (saida += d));
    filho.on('close', (status) => {
      if (filho.killed) return reject(new Error(`o comando passou de ${PRAZO_DO_COMANDO_S} s: cli ${args.join(' ')}`));
      resolve({ status, saida });
    });
  });
}

export type Geracao = Rodada & { pasta: string; jpg: (n: number) => string };

/** `thumbs --arquivo --saida --perfil`: cada chamada tem a sua pasta. */
export async function gerar(
  linhas: string[],
  o: { perfil?: string; raiz?: string; duble?: string[] } = {},
): Promise<Geracao> {
  const base = mkdtempSync(noAcervo('thumbs_'));
  const arquivo = path.join(base, 'thumbs.txt');
  writeFileSync(arquivo, `${linhas.join('\n')}\n`);
  const pasta = path.join(base, 'saida');
  const r = await rodarCli(
    ['thumbs', `--arquivo=${arquivo}`, `--saida=${pasta}`, `--perfil=${o.perfil ?? 'ensaio_escuro'}`],
    { raiz: o.raiz, duble: o.duble },
  );
  return { ...r, pasta, jpg: (n) => path.join(pasta, `thumb_${n}.jpg`) };
}

export async function gerarOk(linhas: string[], o: Parameters<typeof gerar>[1] = {}): Promise<Geracao> {
  const g = await gerar(linhas, o);
  assert.equal(g.status, 0, g.saida);
  linhas.forEach((_, i) => assert.ok(existsSync(g.jpg(i + 1)), `faltou thumb_${i + 1}.jpg\n${g.saida}`));
  return g;
}

/** Roda só na primeira chamada: testes que leem a mesma geração dividem um render. */
export function umaVez<T>(fazer: () => Promise<T>): () => Promise<T> {
  let feito: Promise<T> | undefined;
  return () => (feito ??= fazer());
}

// 2 renders por vez: cada um abre um empacotamento e um navegador, e a máquina pequena do GitHub não aguenta 8.
const filas: Promise<unknown>[] = [Promise.resolve(), Promise.resolve()];
let pedidos = 0;

/** `umaVez` para geração que renderiza: espera a vez numa das filas. */
export function umaVezNaFila<T>(fazer: () => Promise<T>): () => Promise<T> {
  return umaVez(() => {
    const fila = pedidos++ % filas.length;
    const feito = filas[fila].then(fazer);
    filas[fila] = feito.catch(() => {});
    return feito;
  });
}

export const jpgsDe = (pasta: string): string[] =>
  existsSync(pasta) ? readdirSync(pasta).filter((n) => n.endsWith('.jpg')).sort() : [];

export const linhasDeAviso = (saida: string): string => saida.split('\n').filter((l) => /aviso/i.test(l)).join('\n');

/** Largura e altura lidas do cabeçalho do próprio JPEG. */
export function tamanhoDoJpeg(arquivo: string): { largura: number; altura: number; bytes: number } {
  const b = readFileSync(arquivo);
  assert.deepEqual([b[0], b[1]], [0xff, 0xd8], `${arquivo} não é JPEG`);
  for (let i = 2; i < b.length; ) {
    const marca = b[i + 1];
    if (marca >= 0xc0 && marca <= 0xc3) {
      return { altura: b.readUInt16BE(i + 5), largura: b.readUInt16BE(i + 7), bytes: statSync(arquivo).size };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  throw new Error(`JPEG sem tamanho: ${arquivo}`);
}

export type Pixel = (r: number, g: number, b: number) => boolean;
export const luz = (r: number, g: number, b: number): number => 0.299 * r + 0.587 * g + 0.114 * b;
export const claro: Pixel = (r, g, b) => luz(r, g, b) > 165;
export const escuro: Pixel = (r, g, b) => luz(r, g, b) < 70;
export const vermelho: Pixel = (r, g, b) => r > 130 && g < 120 && b < 120 && r - g > 50;
export const ciano: Pixel = (r, g, b) => r < 110 && g > 160 && b > 160;
export const magenta: Pixel = (r, g, b) => r > 90 && b > 90 && g < 60;

export type Caixa = { x0: number; x1: number; y0: number; y1: number };
export const L = 1280;
export const A = 720;

export function lerImagem(arquivo: string) {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 16 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  const rgb = r.stdout;
  assert.equal(rgb.length, L * A * 3, `${arquivo} não tem 1280x720`);
  const tem = (x: number, y: number, p: Pixel) => p(rgb[(y * L + x) * 3], rgb[(y * L + x) * 3 + 1], rgb[(y * L + x) * 3 + 2]);
  const pontos = (p: Pixel, area: Caixa = { x0: 0, x1: L - 1, y0: 0, y1: A - 1 }) => {
    const achados: { x: number; y: number }[] = [];
    for (let y = area.y0; y <= area.y1; y++) for (let x = area.x0; x <= area.x1; x++) if (tem(x, y, p)) achados.push({ x, y });
    return achados;
  };
  return { rgb, tem, pontos, conta: (p: Pixel, area?: Caixa) => pontos(p, area).length };
}

export function caixaDe(pontos: { x: number; y: number }[]): Caixa {
  assert.ok(pontos.length > 0, 'nada com essa cor no quadro');
  const caixa = { x0: L, x1: 0, y0: A, y1: 0 };
  for (const { x, y } of pontos) {
    caixa.x0 = Math.min(caixa.x0, x);
    caixa.x1 = Math.max(caixa.x1, x);
    caixa.y0 = Math.min(caixa.y0, y);
    caixa.y1 = Math.max(caixa.y1, y);
  }
  return caixa;
}
export const meioX = (pontos: { x: number }[]): number => pontos.reduce((s, p) => s + p.x, 0) / pontos.length;
export const iguais = (a: string, b: string): boolean => readFileSync(a).equals(readFileSync(b));
