// Distância de Levenshtein: quantas letras mudam de um texto para o outro.
function contarDiferencas(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i += 1) {
    const atual = [i];
    for (let j = 1; j <= b.length; j += 1) {
      const troca = anterior[j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1);
      atual.push(Math.min(anterior[j]! + 1, atual[j - 1]! + 1, troca));
    }
    anterior = atual;
  }
  return anterior[b.length]!;
}

export function acharNomeMaisParecido(nome: string, candidatos: string[]): string | undefined {
  const ordenados = [...candidatos].sort((a, b) => contarDiferencas(nome, a) - contarDiferencas(nome, b));
  return ordenados[0];
}
