import { spring, useCurrentFrame, useVideoConfig } from 'remotion';

export type Caixa = { x: number; y: number; w: number; h: number };

// Em pé, os 12% de cima e os 18% de baixo ficam livres para os botões das redes.
// Não usa o `useTela` da base: as margens dele são outras e mudam com a legenda.
export function useQuadro() {
  const { width, height, fps, durationInFrames } = useVideoConfig();
  const quadro = useCurrentFrame();
  const deitado = width > height;
  const area: Caixa = deitado
    ? { x: 110, y: 90, w: width - 220, h: height - 180 }
    : { x: 70, y: Math.round(height * 0.125), w: width - 140, h: Math.round(height * 0.69) };
  return { quadro, fps, largura: width, altura: height, deitado, area, total: durationInFrames };
}

// Entra rápido, passa um pouco do ponto e assenta. 0 antes de `em`, 1 no fim.
export const mola = (quadro: number, fps: number, em: number, peso = 0.7): number =>
  quadro < em ? 0 : spring({ frame: quadro - em, fps, config: { damping: 11, stiffness: 190, mass: peso } });

// Escala de batida: já visível no quadro `em`, cai de `de` para 1.
export const batida = (quadro: number, fps: number, em: number, de = 1.25): number => de + (1 - de) * mola(quadro, fps, em, 0.6);
