// Onde fica cada peça em cada formato. Cenas vizinhas usam o mesmo retângulo: o corte vira continuação.
export type Retangulo = { x: number; y: number; w: number; h: number; r: number };

export const QUADRO = {
  emPe: {
    titulo: { x: 70, y: 232, w: 940, h: 220, maximo: 98 },
    aparelho: { x: 180, y: 482, w: 720, h: 1062, r: 92 },
    painel: { x: 80, y: 492, w: 920, h: 540, r: 48 },
    teclado: { x: 30, y: 1066, w: 1020, h: 506, r: 40 },
  },
  deitado: {
    titulo: { x: 160, y: 60, w: 1600, h: 160, maximo: 96 },
    aparelho: { x: 270, y: 250, w: 1380, h: 770, r: 34 },
    painel: { x: 440, y: 300, w: 1040, h: 620, r: 44 },
    teclado: null,
  },
};

export const MOLDURA_DO_CELULAR = 16;

// A área de tela dentro da moldura do aparelho.
export const telaDo = (a: Retangulo, deitado: boolean): Retangulo => {
  const m = deitado ? 3 : MOLDURA_DO_CELULAR;
  return { x: a.x + m, y: a.y + m, w: a.w - 2 * m, h: a.h - 2 * m, r: a.r - m };
};
