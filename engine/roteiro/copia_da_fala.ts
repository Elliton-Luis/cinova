// Diz se um texto da tela copia a fala da cena em vez de resumir.
import { dividirPalavras } from './palavras.ts';
import { normalizarPalavra } from './tempo_dos_elementos.ts';

const PALAVRAS_EM_SEQUENCIA = 5;
const PALAVRAS_DE_CONTEUDO_MINIMAS = 5;
const PARTE_DO_CONTEUDO_NA_FALA = 0.8;

const PALAVRAS_DE_LIGACAO = new Set(
  (
    'a o as os um uma uns umas de do da dos das em no na nos nas num numa por pelo pela pelos pelas para pra com sem sob sobre ' +
    'e ou mas que se nao nem ja e ser sao era foi esta estao estar ha tem ter como mais menos muito muita pouco tao tambem so ' +
    'quando onde quem qual quais isso isto aquilo esse essa esses essas este aquele aquela ele ela eles elas eu voce nos me te ' +
    'lhe seu sua seus suas meu minha ao aos porque pois entao la ai ne ate entre cada todo toda'
  ).split(' '),
);

const separar = (texto: string): string[] => dividirPalavras(texto).map(normalizarPalavra).filter(Boolean);

function temSequencia(texto: string[], fala: string[]): boolean {
  const daFala = ` ${fala.join(' ')} `;
  for (let i = 0; i + PALAVRAS_EM_SEQUENCIA <= texto.length; i++) {
    if (daFala.includes(` ${texto.slice(i, i + PALAVRAS_EM_SEQUENCIA).join(' ')} `)) return true;
  }
  return false;
}

export function copiaAFala(textoDaTela: string, fala: string): boolean {
  const texto = separar(textoDaTela);
  const dita = separar(fala);
  if (temSequencia(texto, dita)) return true;
  const conteudo = texto.filter((p) => !PALAVRAS_DE_LIGACAO.has(p));
  const naFala = new Set(dita);
  const repetidas = conteudo.filter((p) => naFala.has(p)).length;
  return repetidas >= PALAVRAS_DE_CONTEUDO_MINIMAS && repetidas / conteudo.length >= PARTE_DO_CONTEUDO_NA_FALA;
}
