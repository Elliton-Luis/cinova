// O que o filme antigo faz num quadro do vídeo inteiro. Tudo sai do número do quadro e de sementes fixas.
import { random } from 'remotion';
import { LUZ_DA_TROCA, QUADROS_DO_FIM } from '../roteiro/filme_antigo.ts';

export type PedidoDoQuadro = {
  quadro: number; // do vídeo inteiro
  total: number;
  fps: number;
  largura: number;
  altura: number;
  forca: number;
  trocas: number[];
};

export type Mancha = { pontos: string; clara: boolean };
export type Risco = { x1: number; x2: number; opacidade: number; espessura: number };

const QUADROS_DO_COMECO = 26;
export const QUADROS_DA_MARCA = 4;
const ESCORREGO_PX = [430, 235, -60, 26, -10]; // numa tela de 1080 de altura
const TREMOR_DAS_PONTAS_PX = 7;
const PONTOS_BRANCOS_A_CADA_S = 10;
const PONTOS_PRETOS_A_CADA_S = 17;
const QUADROS_DO_PONTO = 2;
const RISCO_A_CADA_S = 11;
const QUADROS_DO_RISCO = 20;
const FIO_A_CADA_S = 19;
const QUADROS_DO_FIO = 15;

const sortear = (...chave: (string | number)[]): number => random(`filme-${chave.join('-')}`);
const entre = (de: number, ate: number, ...chave: (string | number)[]): number => de + (ate - de) * sortear(...chave);
const inteiroEntre = (de: number, ate: number, ...chave: (string | number)[]): number => Math.floor(entre(de, ate + 1, ...chave));

// Ruído suave de -1 a 1 que muda a cada `passo` quadros.
function oscilar(nome: string, quadro: number, passo: number): number {
  const k = Math.floor(quadro / passo);
  const t = (quadro % passo) / passo;
  const curva = t * t * (3 - 2 * t);
  return entre(-1, 1, nome, k) * (1 - curva) + entre(-1, 1, nome, k + 1) * curva;
}

// Um defeito por janela de `aCada` quadros; devolve a janela quando ele está na tela.
function acharDefeito(nome: string, quadro: number, aCada: number, duracao: number): number | null {
  const janela = Math.floor(quadro / aCada);
  const inicio = inteiroEntre(4, Math.max(5, aCada - duracao - 4), nome, janela, 'inicio');
  const dura = inteiroEntre(Math.max(1, Math.floor(duracao / 2)), duracao, nome, janela, 'dura');
  const passou = (quadro % aCada) - inicio;
  return passou >= 0 && passou < dura ? janela : null;
}

// 1 no primeiro e no último quadro do vídeo; 0 fora das pontas.
export const medirPonta = (quadro: number, total: number): number =>
  Math.max(0, 1 - quadro / QUADROS_DO_COMECO, 1 - (total - 1 - quadro) / QUADROS_DO_FIM);

function desenharMancha(clara: boolean, largura: number, altura: number, raio: [number, number], ...chave: (string | number)[]): Mancha {
  const x = entre(20, largura - 20, ...chave, 'x');
  const y = entre(20, altura - 20, ...chave, 'y');
  const tamanho = entre(...raio, ...chave, 't');
  const lados = inteiroEntre(6, 10, ...chave, 'n');
  const pontos = Array.from({ length: lados }, (_, a) => {
    const angulo = (a * 2 * Math.PI) / lados;
    const r = tamanho * entre(0.45, 1.15, ...chave, a);
    return `${(x + Math.cos(angulo) * r).toFixed(1)},${(y + Math.sin(angulo) * r).toFixed(1)}`;
  });
  return { pontos: pontos.join(' '), clara };
}

export function listarManchas({ quadro, total, fps, largura, altura, forca }: PedidoDoQuadro): Mancha[] {
  const manchas: Mancha[] = [];
  const brancos = acharDefeito('branco', quadro, Math.round((PONTOS_BRANCOS_A_CADA_S * fps) / forca), QUADROS_DO_PONTO);
  // Um ponto por janela: o usuário acha que mais distrai.
  if (brancos !== null) manchas.push(desenharMancha(true, largura, altura, [2, 6], 'branco', brancos));
  const preto = acharDefeito('preto', quadro, Math.round((PONTOS_PRETOS_A_CADA_S * fps) / forca), QUADROS_DO_PONTO);
  if (preto !== null) manchas.push(desenharMancha(false, largura, altura, [2, 6], 'preto', preto));
  const nasPontas = Math.floor(medirPonta(quadro, total) * 5 * forca);
  for (let k = 0; k < nasPontas; k++) {
    manchas.push(desenharMancha(sortear('ponta', quadro, k) < 0.7, largura, altura, [2, 13], 'ponta', quadro, k));
  }
  return manchas;
}

export function listarRiscos({ quadro, total, fps, largura, forca }: PedidoDoQuadro): Risco[] {
  const janela = acharDefeito('risco', quadro, Math.round((RISCO_A_CADA_S * fps) / forca), QUADROS_DO_RISCO);
  const ponta = medirPonta(quadro, total);
  if (janela === null && ponta <= 0.25) return [];
  const x = entre(150, largura - 150, 'risco', janela ?? 'ponta', 'x') + oscilar('risco-treme', quadro, 2) * 4 * forca;
  const riscos = [{ x1: x, x2: x + oscilar('risco-inclina', quadro, 5) * 5 * forca, opacidade: 0.3, espessura: 2 }];
  if (ponta > 0 || sortear('risco', janela ?? 'ponta', 'par') < 0.4) riscos.push({ x1: x + 37, x2: x + 39, opacidade: 0.17, espessura: 1 });
  return riscos;
}

// O fio fica preso na borda: nasce no alto ou num dos lados e anda em curva.
export function desenharFio({ quadro, fps, largura, altura, forca }: PedidoDoQuadro): string | null {
  const janela = acharDefeito('fio', quadro, Math.round((FIO_A_CADA_S * fps) / forca), QUADROS_DO_FIO);
  if (janela === null) return null;
  const borda = inteiroEntre(0, 2, 'fio', janela, 'borda');
  const lado = entre(150, 500, 'fio', janela, 'y') * (altura / 1080);
  let x = borda === 0 ? entre(200, largura - 200, 'fio', janela, 'x') : borda === 1 ? 0 : largura;
  let y = borda === 0 ? 0 : lado;
  let angulo = [Math.PI / 2, 0, Math.PI][borda];
  const curva = entre(-0.09, 0.09, 'fio', janela, 'curva');
  const treme = oscilar('fio-treme', quadro, 2) * 2 * forca;
  const pontos: string[] = [];
  for (let k = 0; k < 34; k++) {
    pontos.push(`${(x + treme).toFixed(1)},${y.toFixed(1)}`);
    angulo += curva + entre(-0.07, 0.07, 'fio', janela, k);
    x += Math.cos(angulo) * 7;
    y += Math.sin(angulo) * 7;
  }
  return pontos.join(' ');
}

// A janela do projetor: o quadro respira cerca de 1 pixel, e treme mais nas pontas.
export function calcularRespiro({ quadro, total, altura, forca }: PedidoDoQuadro): { x: number; y: number; escala: number } {
  const x = oscilar('x-lento', quadro, 9) * 0.9 + oscilar('x-rapido', quadro, 2) * 0.35;
  const ponta = medirPonta(quadro, total);
  const y = oscilar('y-lento', quadro, 7) * 1.2 + oscilar('y-rapido', quadro, 2) * 0.5 + ponta * oscilar('y-ponta', quadro, 1) * TREMOR_DAS_PONTAS_PX;
  // A ampliação cobre a borda que o movimento descobre, também no tremor das pontas.
  const escala = 1 + (0.004 + (ponta * 2 * TREMOR_DAS_PONTAS_PX) / altura) * forca;
  return { x: x * forca, y: y * forca, escala };
}

/** Ganho da luz (1 é a imagem como está). Fora das pontas, varia até 3%. */
export function calcularLuz({ quadro, total, forca }: PedidoDoQuadro): number {
  const variacao = 0.018 * oscilar('luz-lenta', quadro, 3) + 0.012 * oscilar('luz-rapida', quadro, 1);
  return 1 + (variacao + medirPonta(quadro, total) * 0.16 * oscilar('luz-ponta', quadro, 1)) * forca;
}

export const calcularLuzQuente = ({ quadro, total, forca }: PedidoDoQuadro): number =>
  medirPonta(quadro, total) ** 2 * (0.4 + 0.2 * oscilar('quente', quadro, 1)) * forca;

/** Quanto o filme desceu no começo de uma cena com `filme=troca`; `null` fora dele. */
export function calcularEscorrego({ quadro, altura, forca, trocas }: PedidoDoQuadro): { px: number; borrado: boolean } | null {
  const passo = trocas.map((t) => quadro - t).find((q) => q >= 0 && q < ESCORREGO_PX.length);
  if (passo === undefined) return null;
  return { px: ESCORREGO_PX[passo] * forca * (altura / 1080), borrado: passo < 2 };
}
