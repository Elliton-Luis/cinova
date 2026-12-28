import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';

export const INCLINACAO_DO_CARIMBO_GRAUS = 6;

// Tamanho da letra e altura que o carimbo ocupa na tela, já inclinado.
export function medirCarimbo(texto: string, largura: number, maximo: number) {
  const tamanho = tamanhoQueCabe(texto, { largura: largura * 0.78, altura: maximo * 1.1, maxima: maximo, entrelinha: 1, larguraDaLetra: LARGURA_DA_LETRA.carimbo });
  const comprimento = tamanho * (texto.length * LARGURA_DA_LETRA.carimbo + 0.65);
  const angulo = (INCLINACAO_DO_CARIMBO_GRAUS * Math.PI) / 180;
  return { tamanho, altura: tamanho * 1.36 * Math.cos(angulo) + comprimento * Math.sin(angulo) };
}
