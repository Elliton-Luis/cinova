// Curvas de movimento: saída rápida e freio longo, sem quique.
export const limitar = (v: number, de = 0, ate = 1): number => Math.min(ate, Math.max(de, v));
export const misto = (a: number, b: number, q: number): number => a + (b - a) * q;

const fracao = (t: number, de: number, dur: number): number => limitar((t - de) / Math.max(1e-6, dur));

export const chega = (t: number, de: number, dur = 0.55): number => {
  const p = fracao(t, de, dur);
  return p >= 1 ? 1 : (1 - 2 ** (-9 * p)) / (1 - 2 ** -9);
};

// Acelera: para o que vai embora.
export const parte = (t: number, de: number, dur = 0.35): number => fracao(t, de, dur) ** 3;

export const suave = (t: number, de: number, dur: number): number => {
  const p = fracao(t, de, dur);
  return p < 0.5 ? 4 * p * p * p : 1 - (-2 * p + 2) ** 3 / 2;
};

// Vai e volta uma vez: o afundar de um botão.
export const pulso = (t: number, de: number, dur: number): number => {
  const p = fracao(t, de, dur);
  return p <= 0 || p >= 1 ? 0 : Math.sin(p * Math.PI);
};
