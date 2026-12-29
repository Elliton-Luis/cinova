// Apoio dos testes da T39: cada cenário tem a sua raiz de dados, com selos e obras sintéticos.
import { ffmpeg, noAcervo, opcao, rodarCli } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

export const VERDE = '0x00C800';
export const AZUL = '0x0000E6';
export const MAGENTA = '0xE600E6';

export type Raiz = { dados: string; selos: string; obra: (nome: string, lavfi: string) => string };

/** `selos`: nome do arquivo -> filtro lavfi. Sem `selos`, a raiz não tem a pasta canal/. */
export function criarRaiz(selos?: Record<string, string>): Raiz {
  const dados = mkdtempSync(noAcervo('raiz_'));
  const pasta = path.join(dados, 'canal', 'selo_da_thumb');
  mkdirSync(path.join(dados, 'assets', 'imagens'), { recursive: true });
  if (selos) mkdirSync(pasta, { recursive: true });
  for (const [nome, lavfi] of Object.entries(selos ?? {})) {
    ffmpeg(['-f', 'lavfi', '-i', lavfi, '-frames:v', '1', '-c:v', 'png', '-f', 'image2', path.join(pasta, nome)]);
  }
  const obra = (nome: string, lavfi: string) => {
    ffmpeg(['-f', 'lavfi', '-i', lavfi, '-frames:v', '1', path.join(dados, 'assets', 'imagens', `${nome}.png`)]);
    return `assets/imagens/${nome}.png`;
  };
  return { dados, selos: pasta, obra };
}

export const liso = (cor: string, tamanho = '256x256'): string => `color=${cor}:s=${tamanho},format=rgb24`;
export const caixa = (x: number, y: number, w: number, h: number, cor: string): string =>
  `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${cor}:t=fill`;

/** Linha de `desmorona` com uma letra só: os cantos do alto ficam com a obra. */
export const linha = (n: number, obra: string, extra = ''): string => opcao(n, 'desmorona', `imagem="${obra}" texto="I" ${extra}`);

export async function gerarNaRaiz(raiz: Raiz, linhas: string[], duble?: string, env: Record<string, string> = {}) {
  const base = mkdtempSync(path.join(raiz.dados, 'thumbs_'));
  const arquivo = path.join(base, 'thumbs.txt');
  writeFileSync(arquivo, `${linhas.join('\n')}\n`);
  const pasta = path.join(base, 'saida');
  const r = await rodarCli(['thumbs', `--arquivo=${arquivo}`, `--saida=${pasta}`, '--perfil=ensaio_escuro'], {
    env: ambienteDoFilho({ HS_CODIFICADOR: 'cpu', HS_RAIZ_DADOS: raiz.dados, ...env }),
    duble: duble ? [duble] : undefined,
  });
  return { ...r, pasta, jpg: (n: number) => path.join(pasta, `thumb_${n}.jpg`) };
}

export async function gerarOkNaRaiz(...args: Parameters<typeof gerarNaRaiz>) {
  const g = await gerarNaRaiz(...args);
  assert.equal(g.status, 0, g.saida);
  args[1].forEach((_, i) => assert.ok(existsSync(g.jpg(i + 1)), `faltou thumb_${i + 1}.jpg\n${g.saida}`));
  return g;
}

export function rgbDe(arquivo: string): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'],
    { maxBuffer: 32 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  return r.stdout;
}
