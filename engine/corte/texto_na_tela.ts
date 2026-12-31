import { escaparAss } from '../audio/legendas_ass.ts';

const LARGURA_UTIL = 960;
const LARGURA_DE_UMA_LETRA = 0.45;
// Estes sinais passam de 0,45 da altura da letra na fonte condensada: contam mais.
const LETRA_LARGA = /[W@%]/g;
const ACRESCIMO_DA_LETRA_LARGA = 0.3;

const EMOJI = /[\p{Extended_Pictographic}\p{Emoji_Modifier}\p{Regional_Indicator}\u200D\uFE0E\uFE0F\u20E3\u{E0020}-\u{E007F}\uFFFD]/gu;

// O que sobra nunca vira comando do .ass.
export const limparTexto = (texto: string): string =>
  escaparAss(texto.replace(EMOJI, '').replace(/\s+/g, ' ')).trim();

export const contarLetras = (texto: string): number => [...texto].length;

export const contarLetrasNaTela = (texto: string): number =>
  contarLetras(texto) + ACRESCIMO_DA_LETRA_LARGA * (texto.match(LETRA_LARGA)?.length ?? 0);

// Maior tamanho em que a linha cabe na largura útil.
export const calcularTamanhoQueCabe = (letras: number, tamanhoDoEstilo: number, escala = 1): number =>
  Math.min(tamanhoDoEstilo, Math.floor(LARGURA_UTIL / (LARGURA_DE_UMA_LETRA * letras * escala)));
