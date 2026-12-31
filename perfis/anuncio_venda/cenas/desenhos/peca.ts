// O que os desenhos de produto têm em comum.
export const MASSA = '#E3A857';
export const PAO = '#D98E3B';
export const CARNE = '#6B3A24';
export const GOMA = '#2C261F';

// `t` em segundos.
// `escuro`: sem a sombra no chão. Com contorno claro ou inclinada, ela ficaria errada.
export type Peca = (p: { t: number; escuro: boolean }) => React.ReactNode;

// Vai de 0 a 1 e volta, sem parar.
export const vaivem = (t: number, periodo: number): number => (1 - Math.cos((t / periodo) * Math.PI * 2)) / 2;
