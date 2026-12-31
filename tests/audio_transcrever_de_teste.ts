// T58: Speechmatics de mentira em 127.0.0.1 e audios pequenos. Nenhum teste sai do PC.
// O processo que importa este modulo ja tem HS_RAIZ_DADOS numa pasta temporaria.
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { createServer, type IncomingMessage, type ServerResponse } from 'node:http';
import type { AddressInfo } from 'node:net';
import path from 'node:path';
import { after } from 'node:test';
import { criarAudioTranscrever } from '../cabine/ferramentas/audio_transcrever.ts';
import { executarFerramenta } from '../cabine/ferramentas/executar.ts';
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { montarLive } from './live_de_teste.ts';

export const CHAVE = 'chave-de-mentira-7c1d9e';
export const LIVES = path.join(PASTA_DADOS_TESTE, 'lives');

let contador = 0;
/** A pasta da live de um som em <live>/som/. */
export const pastaDaLive = (audio: string) => path.dirname(path.dirname(audio));
export const idDaLive = (audio: string): string =>
  JSON.parse(readFileSync(path.join(pastaDaLive(audio), 'live.json'), 'utf-8')).id;

/** Um Ogg de verdade em lives/<pasta>/som/<nome>. Cada live tem id proprio. */
export function criarAudio(nome = 'som.ogg', segundos = 2): string {
  contador += 1;
  const id = (0xabc000000000 + process.pid * 1000 + contador).toString(16).slice(-12);
  const modelo = path.join(PASTA_DADOS_TESTE, 'midia', `${contador}.ogg`);
  mkdirSync(path.dirname(modelo), { recursive: true });
  refazerSom(modelo, 300 + contador, segundos);
  const live = montarLive(PASTA_DADOS_TESTE, modelo, { nome: `2026-01-02_teste_${process.pid}_${contador}`, ficha: { id } });
  return copiarPara(modelo, path.join(live.pasta, 'som', nome));
}

/** Grava (ou refaz) o som: outra frequencia da outros bytes. */
export function refazerSom(destino: string, frequencia: number, segundos = 2): void {
  ffmpeg(['-f', 'lavfi', '-i', `sine=frequency=${frequencia}:duration=${segundos}`,
    '-c:a', 'libopus', '-ac', '1', '-ar', '16000', '-b:a', '32k', '-f', 'ogg', destino]);
}

export function copiarPara(origem: string, destino: string): string {
  mkdirSync(path.dirname(destino), { recursive: true });
  copyFileSync(origem, destino);
  return destino;
}

export function arquivosDaPasta(audio: string, prefixo: string): string[] {
  const pasta = path.join(pastaDaLive(audio), 'transcricao');
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta)
    .filter((n) => n.startsWith(prefixo) && n.endsWith('.json'))
    .map((n) => path.join(pasta, n));
}
export const marcas = (audio: string) => arquivosDaPasta(audio, 'trabalho_');
export const guardadas = (audio: string) => arquivosDaPasta(audio, 'palavras_');

/** Todo o texto gravado na pasta de dados. */
export function textoGravado(pasta = PASTA_DADOS_TESTE): string {
  if (!existsSync(pasta)) return '';
  return readdirSync(pasta).map((nome) => {
    const item = path.join(pasta, nome);
    return statSync(item).isDirectory() ? textoGravado(item) : `${nome}\n${readFileSync(item, 'latin1')}`;
  }).join('\n');
}

export const palavra = (content: string, de: number, ate: number, speaker = 'S1', confidence = 0.9) =>
  ({ type: 'word', start_time: de, end_time: ate, alternatives: [{ content, confidence, speaker }] });
export const ponto = (content: string, em: number) =>
  ({ type: 'punctuation', start_time: em, end_time: em, alternatives: [{ content, confidence: 1, speaker: 'S1' }] });

export const TRANSCRICAO = {
  results: [
    palavra('Olá', 0.1, 0.5, 'S2', 0.98), ponto(',', 0.5),
    palavra('tudo', 0.6, 0.9, 'S1', 0.7), palavra('bem', 0.9, 1.2, 'UU', 0.5), ponto('?', 1.2),
    palavra('sim', 1.3, 1.6, 'S2', 0.8),
  ],
  audio_events: [{ type: 'laughter', start_time: 1.6, end_time: 1.9 }],
};

export type Pedido = { metodo: string; url: string; cabecalhos: IncomingMessage['headers']; corpo: Buffer };
type Resposta = { status?: number; corpo?: unknown; derrubar?: boolean; calar?: boolean };
type Roteiro = {
  envio: (numero: number) => Resposta | Promise<Resposta>;
  estado: (numero: number) => Resposta;
  texto: () => Resposta;
  apagar: () => Resposta;
};

export async function subirServidor(mudancas: Partial<Roteiro> = {}) {
  const pedidos: Pedido[] = [];
  let envios = 0;
  let consultas = 0;
  const roteiro: Roteiro = {
    envio: (n) => ({ status: 201, corpo: { id: `job-${n}` } }),
    estado: () => ({ corpo: { job: { status: 'done' } } }),
    texto: () => ({ corpo: TRANSCRICAO }),
    apagar: () => ({ corpo: {} }),
    ...mudancas,
  };
  const escolher = (metodo: string, url: string) => {
    if (metodo === 'POST') return roteiro.envio(++envios);
    if (metodo === 'DELETE') return roteiro.apagar();
    if (url.includes('/transcript')) return roteiro.texto();
    return roteiro.estado(++consultas);
  };
  const atender = async (req: IncomingMessage, res: ServerResponse) => {
    const partes: Buffer[] = [];
    for await (const parte of req) partes.push(parte as Buffer);
    const pedido = { metodo: req.method!, url: req.url!, cabecalhos: req.headers, corpo: Buffer.concat(partes) };
    pedidos.push(pedido);
    const r = await escolher(pedido.metodo, pedido.url);
    if (r.calar) return;
    if (r.derrubar) return void req.socket.destroy();
    res.writeHead(r.status ?? 200, { 'content-type': 'application/json', connection: 'close' });
    res.end(typeof r.corpo === 'string' ? r.corpo : JSON.stringify(r.corpo ?? {}));
  };
  const servidor = createServer((req, res) => void atender(req, res).catch(() => req.socket.destroy()));
  await new Promise<void>((ok) => servidor.listen(0, '127.0.0.1', ok));
  const fechar = () => {
    servidor.closeAllConnections();
    servidor.close();
  };
  after(fechar);
  return {
    base: `http://127.0.0.1:${(servidor.address() as AddressInfo).port}/v2`,
    pedidos,
    roteiro,
    fechar,
    envios: () => pedidos.filter((p) => p.metodo === 'POST').length,
    trilha: () => pedidos.map((p) => `${p.metodo} ${p.url}`),
  };
}

export async function transcrever(base: string, audio: string, extras: string[] = ['--enviar'], chave: string | null = CHAVE) {
  let relogio = 1_000_000;
  const esperas: number[] = [];
  const ferramenta = criarAudioTranscrever({
    enderecoBase: base,
    lerChave: () => chave ?? undefined,
    esperar: async (ms: number) => {
      esperas.push(ms);
      relogio += ms;
      if (esperas.length > 2000) throw new Error('consulta sem fim');
    },
    agora: () => relogio,
  });
  let stdout = '';
  let stderr = '';
  const codigo = await executarFerramenta(ferramenta, [`--audio=${audio}`, ...extras, '--json'], {
    stdout: (t) => void (stdout += t),
    stderr: (t) => void (stderr += t),
  });
  const saida = JSON.parse(stdout);
  const erro: string | undefined = saida.erros?.map((e: { codigo: string }) => e.codigo).join();
  return { codigo, saida, erro, stdout, stderr, esperas };
}

export function conferirCerto(r: Awaited<ReturnType<typeof transcrever>>) {
  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  return r.saida.resultado;
}

export function subirFilho(base: string, audio: string) {
  const filho = spawn(process.execPath, [path.join(import.meta.dirname, 'audio_transcrever_filho_de_teste.ts'), base, audio], {
    env: process.env, stdio: ['ignore', 'pipe', 'pipe'],
  });
  let stdout = '';
  filho.stdout.on('data', (t) => (stdout += t));
  filho.stderr.on('data', (t) => (stdout += t));
  const fim = new Promise<string>((ok) => filho.on('close', () => ok(stdout)));
  after(() => void filho.kill());
  return { filho, fim };
}

export async function esperarAte(condicao: () => boolean, oQue: string) {
  const limite = Date.now() + 15_000;
  while (!condicao()) {
    assert.ok(Date.now() < limite, `nao aconteceu: ${oQue}`);
    await new Promise((ok) => setTimeout(ok, 20));
  }
}
