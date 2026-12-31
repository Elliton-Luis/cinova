import { readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { SO_ARQUIVOS_LOCAIS } from '../audio/bruto/ler_origem.ts';
import { DIR_MARCAS } from '../caminhos.ts';
import { rodarFfmpeg } from './rodar_ffmpeg.ts';
import { ALTURA_DO_CORTE, FalhaDeCorte, LARGURA_DO_CORTE } from './tipos.ts';

const ASSINATURA_PNG = '89504e470d0a1a0a';
const TIPOS_COM_ALFA = new Set([4, 6]);

// Entrada do FFmpeg que só lê a máscara como PNG local.
export const entradaDaMascara = (arquivo: string): string[] => [...SO_ARQUIVOS_LOCAIS, '-f', 'png_pipe', '-i', arquivo];

// Paleta e cinza guardam a transparência no bloco `tRNS`, antes dos pontos da imagem.
function ehPngDaTela(bytes: Buffer): boolean {
  if (bytes.length < 33 || bytes.subarray(0, 8).toString('hex') !== ASSINATURA_PNG) return false;
  if (bytes.readUInt32BE(16) !== LARGURA_DO_CORTE || bytes.readUInt32BE(20) !== ALTURA_DO_CORTE) return false;
  if (TIPOS_COM_ALFA.has(bytes[25]!)) return true;
  for (let posicao = 8; posicao + 8 <= bytes.length; posicao += bytes.readUInt32BE(posicao) + 12) {
    const bloco = bytes.toString('latin1', posicao + 4, posicao + 8);
    if (bloco === 'tRNS') return true;
    if (bloco === 'IDAT') return false;
  }
  return false;
}

const MASCARA_DA_MARCA = 'mascara.png';

const recusar = () =>
  new FalhaDeCorte('mascara_invalida', 'A máscara precisa ser um PNG de 1080x1920 com transparência, da pasta da marca.');

// A máscara é um nome dentro de `marcas/<marca>/`. Sem marca ou sem o arquivo, o corte sai sem ela.
export async function escolherMascara(pedida: string | undefined, marca: string | null): Promise<string | undefined> {
  const nome = pedida ?? MASCARA_DA_MARCA;
  if (/[/\\]|\.\./.test(nome)) throw recusar();
  if (!marca) return undefined;
  const arquivo = path.join(DIR_MARCAS, marca, nome);
  if (!statSync(arquivo, { throwIfNoEntry: false })?.isFile()) return undefined;
  const abre =
    ehPngDaTela(readFileSync(arquivo)) &&
    (await rodarFfmpeg(['-v', 'error', '-xerror', ...entradaDaMascara(arquivo), '-f', 'null', '-'])).codigo === 0;
  if (!abre) throw recusar();
  return arquivo;
}
