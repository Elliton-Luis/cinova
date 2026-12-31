// Grito sem palavra e barulho do jogo aparecem no volume: estes instantes nunca são cortados.
import { TAXA_DO_SOM, type Intervalo } from './tipos.ts';

const JANELA_S = 0.1;
const JANELAS_DE_UM_PICO = 5;
export const AMOSTRAS_POR_JANELA = TAXA_DO_SOM * JANELA_S;
const ACIMA_DA_FALA_DB = 6;

type Pedido = { volumes: number[]; inicio_s: number; palavras: Intervalo[] };

// O volume, em dB, de cada janela inteira.
export function medirJanelas(amostras: Float32Array, canais: number): number[] {
  const tamanho = AMOSTRAS_POR_JANELA * canais;
  return Array.from({ length: Math.floor(amostras.length / tamanho) }, (_, janela) => {
    let soma = 0;
    for (let i = janela * tamanho; i < (janela + 1) * tamanho; i++) soma += amostras[i]! * amostras[i]!;
    return 10 * Math.log10(soma / tamanho + 1e-12);
  });
}

function mediana(valores: number[]): number {
  const ordem = [...valores].sort((a, b) => a - b);
  const meio = Math.floor(ordem.length / 2);
  return ordem.length % 2 ? ordem[meio]! : (ordem[meio - 1]! + ordem[meio]!) / 2;
}

export function encontrarPicos({ volumes, inicio_s, palavras }: Pedido): Intervalo[] {
  const instante = (janela: number) => inicio_s + janela * JANELA_S;
  const comPalavra = volumes.filter((_, i) => palavras.some((p) => p.de < instante(i + 1) && p.ate > instante(i)));
  if (!comPalavra.length) return [];
  const limiar = mediana(comPalavra) + ACIMA_DA_FALA_DB;

  const picos: Intervalo[] = [];
  let comeco: number | undefined;
  for (let i = 0; i <= volumes.length; i++) {
    if (i < volumes.length && volumes[i]! >= limiar) {
      comeco ??= i;
      continue;
    }
    if (comeco !== undefined && i - comeco >= JANELAS_DE_UM_PICO) picos.push({ de: instante(comeco), ate: instante(i) });
    comeco = undefined;
  }
  return picos;
}
