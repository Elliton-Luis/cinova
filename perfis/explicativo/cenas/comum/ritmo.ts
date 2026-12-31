// Curvas de movimento, sem quique. Todas vão de 0 a 1.
export const limitar = (v: number, de = 0, ate = 1): number => Math.min(ate, Math.max(de, v));
export const misto = (a: number, b: number, q: number): number => a + (b - a) * q;

// Aceleração e freio suaves entre os instantes `de` e `ate`.
export function suave(t: number, de: number, ate: number): number {
  const p = limitar((t - de) / Math.max(1e-6, ate - de));
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
}

// Só freio: para o que chega.
export const chegar = (t: number, de: number, ate: number): number => 1 - (1 - limitar((t - de) / Math.max(1e-6, ate - de))) ** 3;

// Vai e volta uma vez.
export const pulso = (t: number, de: number, ate: number): number =>
  t <= de || t >= ate ? 0 : Math.sin(((t - de) / (ate - de)) * Math.PI);
