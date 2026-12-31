import { limparTexto } from './texto_na_tela.ts';
import type { PalavraDoCorte } from './tipos.ts';

const PALAVRAS_POR_GRUPO = 4;
const LETRAS_POR_GRUPO = 16;
const INTERVALO_QUE_SEPARA_S = 0.5;
const PONTUACAO_FINAL = /[.!?…]["'”’)\]]*$/;

const contar = (palavras: PalavraDoCorte[]): number =>
  palavras.reduce((soma, p) => soma + p.texto.replace(/[^\p{L}\p{N}]/gu, '').length, 0);

function abreGrupo(grupo: PalavraDoCorte[], palavra: PalavraDoCorte): boolean {
  const anterior = grupo.at(-1)!;
  return (
    grupo.length >= PALAVRAS_POR_GRUPO ||
    contar([...grupo, palavra]) > LETRAS_POR_GRUPO ||
    PONTUACAO_FINAL.test(anterior.texto) ||
    anterior.pessoa !== palavra.pessoa ||
    palavra.de - anterior.ate > INTERVALO_QUE_SEPARA_S
  );
}

export function agruparPalavras<T extends PalavraDoCorte>(palavras: T[]): T[][] {
  const grupos: T[][] = [];
  // Palavra que some na limpeza, ou só vírgula e ponto, não aparece.
  for (const palavra of palavras.filter((p) => limparTexto(p.texto).replace(/[,.]+$/, ''))) {
    const grupo = grupos.at(-1);
    if (!grupo || abreGrupo(grupo, palavra)) grupos.push([palavra]);
    else grupo.push(palavra);
  }
  return grupos;
}
