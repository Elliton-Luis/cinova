// Marca as palavras da fala que já estão inteiras no texto grande de uma citação.
import { dividirPalavras } from '../roteiro/palavras.ts';
import { normalizarPalavra } from '../roteiro/tempo_dos_elementos.ts';

// Menos que isso é coincidência: um "não" solto continua na legenda.
const SEQUENCIA_MINIMA = 3;

export function marcarCitadas(faladas: string[], textoGrande: string): boolean[] {
  const fala = faladas.map(normalizarPalavra);
  const tela = dividirPalavras(textoGrande).map(normalizarPalavra).filter(Boolean);
  const naTela = ` ${tela.join(' ')} `;
  const minimo = Math.min(SEQUENCIA_MINIMA, tela.length);
  const citadas = fala.map(() => false);
  for (let inicio = 0; minimo > 0 && inicio < fala.length; inicio++) {
    let fim = inicio;
    while (fim < fala.length && naTela.includes(` ${fala.slice(inicio, fim + 1).join(' ')} `)) fim++;
    if (fim - inicio < minimo) continue;
    citadas.fill(true, inicio, fim);
    inicio = fim - 1;
  }
  return citadas;
}
