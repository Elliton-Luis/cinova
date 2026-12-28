// Lê um número escrito em dígitos ou por extenso a partir de uma posição da lista de palavras.
import type { ListasDaFala } from './listas_da_fala.ts';

export type NumeroLido = { valor: number; fim: number };
type Numeros = ListasDaFala['numeros'];

const DIGITOS = /^\d+(\.\d+)?$/;

const lerDe = (tabela: Readonly<Record<string, number>>, palavra: string | undefined, i: number): NumeroLido | null =>
  palavra !== undefined && Object.hasOwn(tabela, palavra) ? { valor: tabela[palavra], fim: i + 1 } : null;

// "e" só liga a uma parte menor: "cinco e dez" continua a ser dois números.
function somarLigado(base: NumeroLido, palavras: string[], n: Numeros, ler: (i: number) => NumeroLido | null): NumeroLido {
  const resto = palavras[base.fim] === n.ligacao ? ler(base.fim + 1) : null;
  return resto ? { valor: base.valor + resto.valor, fim: resto.fim } : base;
}

function lerAteNoventaENove(palavras: string[], i: number, n: Numeros): NumeroLido | null {
  const dezena = lerDe(n.dezenas, palavras[i], i);
  if (dezena) return somarLigado(dezena, palavras, n, (j) => lerDe(n.unidades, palavras[j], j));
  return lerDe(n.deDezADezenove, palavras[i], i) ?? lerDe(n.unidades, palavras[i], i);
}

function lerGrupo(palavras: string[], i: number, n: Numeros): NumeroLido | null {
  const palavra = palavras[i];
  if (palavra !== undefined && DIGITOS.test(palavra)) return { valor: Number(palavra), fim: i + 1 };
  if (palavra === n.cem) return { valor: 100, fim: i + 1 };
  if (palavra === n.cento) {
    if (palavras[i - 1] === n.antesDeCentoQueNaoConta || palavras[i + 1] !== n.ligacao) return null;
    const resto = lerAteNoventaENove(palavras, i + 2, n);
    return resto ? { valor: 100 + resto.valor, fim: resto.fim } : null;
  }
  const centena = lerDe(n.centenas, palavra, i);
  if (centena) return somarLigado(centena, palavras, n, (j) => lerAteNoventaENove(palavras, j, n));
  return lerAteNoventaENove(palavras, i, n);
}

// "e meio" depois do número ou da escala: devolve a posição seguinte.
function fimDoMeio(palavras: string[], i: number, n: Numeros): number | null {
  return palavras[i] === n.ligacao && n.metades.has(palavras[i + 1]) ? i + 2 : null;
}

function lerGrupoComMeio(palavras: string[], i: number, n: Numeros): NumeroLido | null {
  const grupo = lerGrupo(palavras, i, n);
  const fim = grupo && fimDoMeio(palavras, grupo.fim, n);
  return grupo && fim ? { valor: grupo.valor + 0.5, fim } : grupo;
}

function lerInteiro(palavras: string[], i: number, n: Numeros, teto = Infinity): NumeroLido | null {
  const grupo = lerGrupoComMeio(palavras, i, n);
  const escalaSozinha = lerDe(n.escalas, palavras[i], i);
  // Sem grupo antes, só "mil" é número: "milhão" sozinho fica como palavra.
  let atual = grupo ?? (escalaSozinha?.valor === 1e3 ? { valor: 1, fim: i } : null);
  if (!atual) return null;
  const escala = lerDe(n.escalas, palavras[atual.fim], atual.fim);
  if (!escala || escala.valor >= teto) return grupo;
  atual = { valor: atual.valor * escala.valor, fim: escala.fim };
  const meio = fimDoMeio(palavras, atual.fim, n);
  if (meio) return { valor: atual.valor + escala.valor / 2, fim: meio };
  const depois = palavras[atual.fim] === n.ligacao ? atual.fim + 1 : atual.fim;
  const resto = lerInteiro(palavras, depois, n, escala.valor);
  return resto && resto.valor < escala.valor ? { valor: atual.valor + resto.valor, fim: resto.fim } : atual;
}

export function lerNumero(palavras: string[], i: number, n: Numeros): NumeroLido | null {
  const inteiro = lerInteiro(palavras, i, n);
  if (!inteiro || palavras[inteiro.fim] !== n.virgula) return inteiro;
  let fim = inteiro.fim + 1;
  let zeros = '';
  for (; n.unidades[palavras[fim]] === 0 && lerInteiro(palavras, fim + 1, n); fim++) zeros += '0';
  const casas = lerInteiro(palavras, fim, n);
  return casas ? { valor: Number(`${inteiro.valor}.${zeros}${casas.valor}`), fim: casas.fim } : inteiro;
}
