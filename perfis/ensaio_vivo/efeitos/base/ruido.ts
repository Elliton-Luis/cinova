// Ruído com semente fixa: o mesmo desenho em todo render e em todo navegador.
export function sorteio(semente: number): () => number {
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const suavizar = (t: number) => t * t * (3 - 2 * t);

function somarOitava(campo: Float32Array, largura: number, altura: number, celulas: number, peso: number, sortear: () => number): void {
  const colunas = Math.max(2, Math.round(celulas));
  const linhas = Math.max(2, Math.round((celulas * altura) / largura));
  const grade = Float32Array.from({ length: (colunas + 2) * (linhas + 2) }, sortear);
  for (let y = 0; y < altura; y++) {
    const gy = (y / altura) * linhas;
    const [j, ty] = [Math.floor(gy), suavizar(gy % 1)];
    for (let x = 0; x < largura; x++) {
      const gx = (x / largura) * colunas;
      const [i, tx] = [Math.floor(gx), suavizar(gx % 1)];
      const k = j * (colunas + 2) + i;
      const cima = grade[k] + (grade[k + 1] - grade[k]) * tx;
      const baixo = grade[k + colunas + 2] + (grade[k + colunas + 3] - grade[k + colunas + 2]) * tx;
      campo[y * largura + x] += peso * (cima + (baixo - cima) * ty);
    }
  }
}

export function normalizar(campo: Float32Array): Float32Array {
  let [menor, maior] = [Infinity, -Infinity];
  for (const v of campo) {
    if (v < menor) menor = v;
    if (v > maior) maior = v;
  }
  return campo.map((v) => (v - menor) / (maior - menor || 1));
}

/** Reparte o campo para a frente andar em passo parecido, sem perder a forma dele. */
export function equalizar(campo: Float32Array): Float32Array {
  const linear = normalizar(campo);
  const ordem = linear.slice().sort();
  return linear.map((v) => {
    let [baixo, alto] = [0, ordem.length - 1];
    while (baixo < alto) {
      const meio = (baixo + alto) >> 1;
      if (ordem[meio] < v) baixo = meio + 1;
      else alto = meio;
    }
    return (baixo / ordem.length) * 0.6 + v * 0.4;
  });
}

/** Ruído em várias escalas, de 0 a 1, linha por linha. */
export function ruido(largura: number, altura: number, celulas: number, oitavas: number, semente: number): Float32Array {
  const campo = new Float32Array(largura * altura);
  const sortear = sorteio(semente);
  for (let k = 0; k < oitavas; k++) somarOitava(campo, largura, altura, celulas * 2 ** k, 0.5 ** k, sortear);
  return normalizar(campo);
}

export const suave = (inicio: number, fim: number, valor: number): number =>
  suavizar(Math.min(1, Math.max(0, (valor - inicio) / (fim - inicio))));
