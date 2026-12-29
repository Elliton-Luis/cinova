// O selo do canal no canto da thumb: os .png de canal/selo_da_thumb/, colados depois do render.
import { copyFileSync, existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';
import { DIR_SELOS_DO_CANAL } from '../caminhos.ts';

export type SeloDoCanal = { arquivo: string; matiz: number | null };
export type PedidoDeSelo = { numero: number; canto: 'esquerda' | 'direita' };

// Medidas numa thumb de 1280×720.
const LADO_DO_SELO = 112;
const MARGEM = 28;
const LADO_DO_CANTO = LADO_DO_SELO + 2 * MARGEM;

const SOMBRA = { lado: LADO_DO_SELO + 6, opacidade: 170 / 255, desfoque: 6, folga: 18, descida: 4 };

const SATURACAO_VIVA = 0.35;
const BRILHO_VIVO = 0.2;
const DISTANCIA_DE_MATIZ = 25;
const PARTE_QUE_SERVE = 0.12;

const ASSINATURA_PNG = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);

// Matiz em graus, ou null se o pixel é apagado (cinza ou escuro).
function medirMatizVivo(r: number, g: number, b: number): number | null {
  const maximo = Math.max(r, g, b);
  const faixa = maximo - Math.min(r, g, b);
  if (maximo < BRILHO_VIVO * 255 || faixa < SATURACAO_VIVA * maximo || faixa === 0) return null;
  const setor = maximo === r ? (g - b) / faixa : maximo === g ? 2 + (b - r) / faixa : 4 + (r - g) / faixa;
  return Math.round(setor * 60 + 360) % 360;
}

async function decodificar(argumentos: string[], destino: string): Promise<Buffer | null> {
  const r = await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', '-xerror', '-err_detect', 'crccheck+explode', ...argumentos,
    '-frames:v', '1', '-f', 'rawvideo', destino,
  ]);
  return r.codigo === 0 && !r.erro.trim() ? readFileSync(destino) : null;
}

function escolherMatizMaisComum(rgba: Buffer): number | null {
  const contagem = new Array<number>(360).fill(0);
  for (let i = 0; i < rgba.length; i += 4) {
    const matiz = rgba[i + 3] < 128 ? null : medirMatizVivo(rgba[i], rgba[i + 1], rgba[i + 2]);
    if (matiz !== null) contagem[matiz]++;
  }
  const maior = Math.max(...contagem);
  return maior ? contagem.indexOf(maior) : null;
}

async function lerSelo(arquivo: string, pastaTemporaria: string): Promise<SeloDoCanal> {
  const nome = `canal/selo_da_thumb/${path.basename(arquivo)}`;
  const estragado = new Error(`${nome}: PNG estragado. Grave o selo de novo.`);
  const bytes = readFileSync(arquivo);
  if (bytes.length < 24 || !bytes.subarray(0, 8).equals(ASSINATURA_PNG)) throw estragado;
  const largura = bytes.readUInt32BE(16);
  const altura = bytes.readUInt32BE(20);
  if (largura !== altura) throw new Error(`${nome}: o selo precisa ser quadrado, e tem ${largura}×${altura}.`);
  const destino = path.join(pastaTemporaria, 'selo.rgba');
  const rgba = await decodificar(['-i', arquivo, '-pix_fmt', 'rgba'], destino);
  if (!rgba || rgba.length !== largura * altura * 4) throw estragado;
  return { arquivo, matiz: escolherMatizMaisComum(rgba) };
}

// Em ordem de nome. Sem a pasta, o canal não tem selo.
export async function carregarSelosDoCanal(pastaTemporaria: string): Promise<SeloDoCanal[]> {
  if (!existsSync(DIR_SELOS_DO_CANAL)) return [];
  const selos: SeloDoCanal[] = [];
  for (const nome of readdirSync(DIR_SELOS_DO_CANAL).filter((n) => n.toLowerCase().endsWith('.png')).sort()) {
    selos.push(await lerSelo(path.join(DIR_SELOS_DO_CANAL, nome), pastaTemporaria));
  }
  return selos;
}

async function lerCanto(thumb: string, { canto }: PedidoDeSelo, pastaTemporaria: string): Promise<Buffer> {
  const x = canto === 'esquerda' ? '0' : `iw-${LADO_DO_CANTO}`;
  const corte = `crop=${LADO_DO_CANTO}:${LADO_DO_CANTO}:${x}:0`;
  const destino = path.join(pastaTemporaria, 'canto.rgb');
  const rgb = await decodificar(['-i', thumb, '-vf', corte, '-pix_fmt', 'rgb24'], destino);
  if (!rgb) throw new Error(`Falha ao ler o canto da thumb: ${thumb}`);
  return rgb;
}

function medirParteDaCor(rgb: Buffer, cor: number | null): number {
  if (cor === null) return 0;
  let iguais = 0;
  for (let i = 0; i < rgb.length; i += 3) {
    const matiz = medirMatizVivo(rgb[i], rgb[i + 1], rgb[i + 2]);
    if (matiz === null) continue;
    const distancia = Math.abs(matiz - cor);
    if (Math.min(distancia, 360 - distancia) <= DISTANCIA_DE_MATIZ) iguais++;
  }
  return iguais / (rgb.length / 3);
}

async function escolherSelo(
  thumb: string, pedido: PedidoDeSelo, selos: SeloDoCanal[], pastaTemporaria: string,
): Promise<SeloDoCanal> {
  if (selos.length === 1) return selos[0];
  const canto = await lerCanto(thumb, pedido, pastaTemporaria);
  const medidos = selos.map((selo) => ({ selo, parte: medirParteDaCor(canto, selo.matiz) }));
  const servem = medidos.filter((m) => m.parte <= PARTE_QUE_SERVE);
  if (servem.length) return servem[(pedido.numero - 1) % servem.length].selo;
  return medidos.reduce((menor, m) => (m.parte < menor.parte ? m : menor)).selo;
}

function montarFiltroDoSelo({ canto }: PedidoDeSelo): string {
  const x = canto === 'esquerda' ? MARGEM : `W-${LADO_DO_SELO + MARGEM}`;
  const sobra = (SOMBRA.lado - LADO_DO_SELO) / 2 + SOMBRA.folga;
  const xDaSombra = canto === 'esquerda' ? MARGEM - sobra : `W-${LADO_DO_SELO + MARGEM + sobra}`;
  const yDaSombra = MARGEM + SOMBRA.descida - (SOMBRA.lado - LADO_DO_SELO) / 2 - SOMBRA.folga;
  const ladoComFolga = SOMBRA.lado + 2 * SOMBRA.folga;
  const reduzir = (lado: number): string =>
    `premultiply=inplace=1,scale=${lado}:${lado}:flags=lanczos,unpremultiply=inplace=1,format=rgba`;
  // A thumb é um JPEG de faixa completa e matriz BT.601: só o selo muda de cor, e o fundo não é convertido.
  const comoJpeg = 'scale=out_color_matrix=bt601:out_range=pc,format=yuva444p';
  return [
    '[1:v]format=rgba,split[a][b]',
    `[a]${reduzir(SOMBRA.lado)},colorchannelmixer=rr=0:gg=0:bb=0:aa=${SOMBRA.opacidade.toFixed(3)},` +
      `pad=${ladoComFolga}:${ladoComFolga}:${SOMBRA.folga}:${SOMBRA.folga}:black@0,gblur=sigma=${SOMBRA.desfoque},${comoJpeg}[sombra]`,
    `[b]${reduzir(LADO_DO_SELO)},${comoJpeg}[selo]`,
    `[0:v][sombra]overlay=${xDaSombra}:${yDaSombra}:format=yuv444[s]`,
    `[s][selo]overlay=${x}:${MARGEM}:format=yuv444,format=yuvj444p`,
  ].join(';');
}

// Grava o selo por cima da própria thumb e devolve o selo escolhido.
export async function colarSeloNaThumb(
  thumb: string, pedido: PedidoDeSelo, selos: SeloDoCanal[], pastaTemporaria: string,
): Promise<SeloDoCanal> {
  const selo = await escolherSelo(thumb, pedido, selos, pastaTemporaria);
  const comSelo = path.join(pastaTemporaria, 'com_selo.jpg');
  const r = await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', '-i', thumb, '-i', selo.arquivo,
    '-filter_complex', montarFiltroDoSelo(pedido), '-frames:v', '1', '-q:v', '2', comSelo,
  ]);
  if (r.codigo !== 0) throw new Error(`Falha ao pôr o selo do canal na thumb: ${r.erro.trim()}`);
  copyFileSync(comSelo, thumb);
  return selo;
}
