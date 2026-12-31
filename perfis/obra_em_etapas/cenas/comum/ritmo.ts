// Curvas de movimento. Tudo sai do quadro atual.
export const limitar = (v: number): number => Math.min(1, Math.max(0, v));

// 0 antes de `de`, 1 depois de `ate`, com aceleração e freio suaves.
export const trecho = (v: number, de: number, ate: number): number => {
  const q = limitar((v - de) / Math.max(0.0001, ate - de));
  return q * q * (3 - 2 * q);
};

export const entre = (a: number, b: number, q: number): number => a + (b - a) * q;
