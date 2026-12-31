// Peças comuns dos testes da T59. Precisa ser o PRIMEIRO import: isola os dados antes de tudo.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { ambienteDoFilho } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { montarLive } from './live_de_teste.ts';

export const REPOSITORIO = path.resolve(import.meta.dirname, '..');
// Pasta só destes testes. `PASTA_DADOS_TESTE` continua a ser a raiz de segurança deste processo.
export const PASTA_T59 = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'cinova_t59_corte_')));
process.on('exit', () => rmSync(PASTA_T59, { recursive: true, force: true }));
assert.notEqual(PASTA_T59, PASTA_DADOS_TESTE);
export const MIDIA = path.join(PASTA_T59, 'midia');
mkdirSync(MIDIA, { recursive: true });
export const midia = (nome: string) => path.join(MIDIA, nome);
export const novaPasta = (prefixo = 'dados_') => mkdtempSync(path.join(PASTA_T59, prefixo));

export type Palavra = { texto: string; de: number; ate: number; pessoa: number | null; confianca: number };
export type Riso = { de: number; ate: number };

export const palavra = (texto: string, de: number, ate: number, pessoa: number | null = 1): Palavra =>
  ({ texto, de, ate, pessoa, confianca: 0.9 });

export type Video = {
  tamanho?: string;
  duracao: number;
  cor?: string;
  /** Intervalos de quadros (30/s) em que a imagem fica branca. */
  claroes?: [number, number][];
  /** Tons: começo, fim e amplitude. */
  sons?: [number, number, number][];
  filtro?: string;
};

/** Argumentos do FFmpeg para um vídeo liso, com clarões e tons em instantes conhecidos. */
export function entradas({ tamanho = '320x180', duracao, cor = '0x000000', claroes = [], sons = [], filtro }: Video): string[] {
  const quando = claroes.map(([de, ate]) => `between(n,${de},${ate})`).join('+');
  const tons = sons.map(([de, ate, amplitude]) => `${amplitude}*sin(2*PI*1000*t)*between(t,${de},${ate})`).join('+') || '0';
  const filtros = [quando ? `drawbox=c=white:t=fill:enable='${quando}'` : '', filtro ?? ''].filter(Boolean).join(',');
  return [
    '-f', 'lavfi', '-i', `color=c=${cor}:s=${tamanho}:r=30:d=${duracao}`,
    '-f', 'lavfi', '-i', `aevalsrc='${tons}':s=48000:d=${duracao}`,
    ...(filtros ? ['-vf', filtros] : []),
  ];
}

export const H264 = ['-c:v', 'libx264', '-preset', 'ultrafast', '-pix_fmt', 'yuv420p', '-c:a', 'aac'];

export function montarVideo(nome: string, video: Video, saida: string[] = H264): string {
  ffmpeg([...entradas(video), ...saida, midia(nome)]);
  return midia(nome);
}

export type Execucao = { codigo: number | null; stdout: string; stderr: string };

// Prazo folgado: a máquina roda outros testes junto.
export function cli(dados: string, args: string[], extras: Record<string, string> = {}, prazo_ms = 300_000): Promise<Execucao> {
  // Se o prazo estourar, o comando morre sem limpar: a pasta temporária dele fica dentro dos dados do teste.
  const temporaria = path.join(dados, 'temporaria_do_comando');
  mkdirSync(temporaria, { recursive: true });
  const filho = spawn(process.execPath, ['cabine/cli.ts', ...args], {
    cwd: REPOSITORIO, timeout: prazo_ms,
    env: ambienteDoFilho({ HS_RAIZ_DADOS: dados, TEMP: temporaria, TMP: temporaria, TMPDIR: temporaria, ...extras }),
  });
  let stdout = '';
  let stderr = '';
  filho.stdout.on('data', (parte) => (stdout += parte));
  filho.stderr.on('data', (parte) => (stderr += parte));
  return new Promise((resolver) => filho.on('close', (codigo) => resolver({ codigo, stdout, stderr })));
}

export async function ferramenta(dados: string, args: string[], extras: Record<string, string> = {}, prazo_ms?: number) {
  const execucao = await cli(dados, [...args, '--json'], extras, prazo_ms);
  const linha = execucao.stdout.trim();
  assert.ok(linha.startsWith('{'), `sem JSON (saída ${execucao.codigo}): ${linha}\n${execucao.stderr}`);
  return { ...JSON.parse(linha), codigo: execucao.codigo, stderr: execucao.stderr, stdout: execucao.stdout };
}

export type Gravacao = { dados: string; live: string; transcricao: string; palavras: string; original: string };

export const NOME_DAS_PALAVRAS = 'palavras_0123456789ab.json';

export function escreverPalavras(live: string, palavras: Palavra[], risos: Riso[] = [], nome = NOME_DAS_PALAVRAS): string {
  const pasta = path.join(live, 'transcricao');
  mkdirSync(pasta, { recursive: true });
  const arquivo = path.join(pasta, nome);
  const { duracao_s } = JSON.parse(readFileSync(path.join(live, 'live.json'), 'utf-8'));
  writeFileSync(arquivo, JSON.stringify({ versao: 1, idioma: 'pt', duracao_s, palavras, risos }));
  return arquivo;
}

/** `lives/<pasta>/` como o `live-guardar` deixa (T61), com as palavras escritas à mão (T58). */
export async function gravar(
  original: string, palavras: Palavra[], risos: Riso[] = [],
  { dados = novaPasta(), marca = null as string | null, nome = '2026-01-02_teste' } = {},
): Promise<Gravacao> {
  const live = montarLive(dados, original, { nome, ficha: { marca } });
  const arquivo = escreverPalavras(live.pasta, palavras, risos);
  return { dados, live: live.pasta, transcricao: path.dirname(arquivo), palavras: arquivo, original: live.original };
}

/** Pastas de corte da live, em ordem. */
export function listarCortes(live: string): string[] {
  try {
    return readdirSync(path.join(live, 'cortes')).sort();
  } catch {
    return [];
  }
}

export const cortar = (gravacao: Gravacao, titulo = 'OI', extras: string[] = [], ambiente = {}) =>
  ferramenta(gravacao.dados, ['corte-montar', `--palavras=${gravacao.palavras}`, `--titulo=${titulo}`, ...extras], ambiente);

export async function cortarComSucesso(gravacao: Gravacao, titulo = 'OI', extras: string[] = [], ambiente = {}) {
  const r = await cortar(gravacao, titulo, extras, ambiente);
  assert.equal(r.ok, true, JSON.stringify(r));
  return { ...r, video: path.resolve(gravacao.dados, r.resultado.video) };
}

export const temAviso = (resposta: { avisos: string[] }, codigo: string) =>
  resposta.avisos.some((aviso) => aviso.includes(codigo));

export function assertPerto(obtido: number, esperado: number, folga: number, o_que = ''): void {
  assert.ok(Math.abs(obtido - esperado) <= folga, `${o_que} esperado ${esperado} ± ${folga}, obtido ${obtido}`);
}

// ---------------------------------------------------------------- leitura de imagem e som

export type Quadro = { largura: number; dados: Buffer };

function rodar(args: string[], cwd?: string): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...args], { maxBuffer: 512 * 1024 * 1024, cwd });
  assert.equal(r.status, 0, String(r.stderr));
  return r.stdout;
}

/** Todos os quadros do vídeo, reduzidos a 270×480 (um quarto). */
export function lerQuadros(video: string): Quadro[] {
  const bytes = rodar(['-i', video, '-map', '0:v:0', '-vf', 'scale=270:480', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-']);
  const tamanho = 270 * 480 * 3;
  return Array.from({ length: bytes.length / tamanho }, (_, i) =>
    ({ largura: 270, dados: bytes.subarray(i * tamanho, (i + 1) * tamanho) }));
}

export function quadroDaLegenda(pasta: string, ass: string, instante_s: number): Quadro {
  writeFileSync(path.join(pasta, 'l.ass'), ass);
  const dados = rodar(['-f', 'lavfi', '-i', 'color=c=black:s=1080x1920:r=1000:d=0.001', '-vf',
    `setpts=PTS+${instante_s}/TB,ass=l.ass:fontsdir=fontes`, '-frames:v', '1', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], pasta);
  return { largura: 1080, dados };
}

export type Regiao = [x0: number, y0: number, x1: number, y1: number];
export type Cor = [number, number, number];

export const pixel = ({ largura, dados }: Quadro, x: number, y: number): Cor => {
  const i = (y * largura + x) * 3;
  return [dados[i]!, dados[i + 1]!, dados[i + 2]!];
};

/** Pixels da região que passam no critério, como [x, y, cor]. */
export function achar(quadro: Quadro, [x0, y0, x1, y1]: Regiao, criterio: (cor: Cor) => boolean): [number, number, Cor][] {
  const achados: [number, number, Cor][] = [];
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const cor = pixel(quadro, x, y);
      if (criterio(cor)) achados.push([x, y, cor]);
    }
  }
  return achados;
}

export const colorido = (c: Cor) => Math.max(...c) > 150 && Math.max(...c) - Math.min(...c) > 90;
export const branco = (c: Cor) => Math.min(...c) > 200;

export function sondar(arquivo: string) {
  const r = spawnSync('ffprobe', ['-v', 'error', '-count_packets', '-show_streams', '-show_format', '-show_chapters', '-of', 'json', arquivo], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

export function lerSom(arquivo: string): Int16Array {
  const bytes = rodar(['-i', arquivo, '-map', '0:a:0', '-f', 's16le', '-ac', '1', '-ar', '48000', '-']);
  return new Int16Array(new Uint8Array(bytes).buffer);
}

export function medirVolume(arquivo: string): { lufs: number; pico: number } {
  const r = spawnSync('ffmpeg', ['-hide_banner', '-nostats', '-i', arquivo, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-'], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  const resumo = r.stderr.slice(r.stderr.lastIndexOf('Summary:'));
  return { lufs: Number(/I:\s+(-?[\d.]+) LUFS/.exec(resumo)![1]), pico: Number(/Peak:\s+(-?[\d.]+) dBFS/.exec(resumo)![1]) };
}
