import { calcularTamanhoQueCabe, contarLetras, contarLetrasNaTela, limparTexto } from './texto_na_tela.ts';
import { FalhaDeCorte } from './tipos.ts';

const LETRAS_EM_UMA_LINHA = 20;
const TAMANHO_MINIMO = 80;

function quebrarNoMeio(texto: string): string[] {
  if (contarLetras(texto) <= LETRAS_EM_UMA_LINHA) return [texto];
  const espacos = [...texto.matchAll(/ /g)].map((achado) => achado.index);
  if (!espacos.length) return [texto];
  const distancia = (posicao: number) => Math.abs(posicao - (texto.length - 1) / 2);
  const corte = espacos.reduce((melhor, posicao) => (distancia(posicao) < distancia(melhor) ? posicao : melhor));
  return [texto.slice(0, corte), texto.slice(corte + 1)];
}

export function disporTitulo(titulo: string, tamanhoDoEstilo: number): { linhas: string[]; tamanho: number } {
  const marcadas = titulo.split('|').map(limparTexto).filter(Boolean);
  const linhas = titulo.includes('|') ? marcadas : quebrarNoMeio(marcadas[0] ?? '');
  const maisLonga = Math.max(1, ...linhas.map((linha) => contarLetrasNaTela(linha.toLocaleUpperCase('pt-BR'))));
  const tamanho = calcularTamanhoQueCabe(maisLonga, tamanhoDoEstilo);
  if (tamanho < TAMANHO_MINIMO) {
    throw new FalhaDeCorte('titulo_longo', 'Uma linha do título é longa demais para a tela.');
  }
  return { linhas, tamanho };
}
