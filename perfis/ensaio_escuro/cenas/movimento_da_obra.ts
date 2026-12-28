import { interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import type { Movimento } from '../../../engine/roteiro/movimento.ts';
import { CLAMP } from '../../_base/params.ts';

const APROXIMACAO = 0.06;
const ESCALA_DO_DESLIZE = 1.05;
const DESLIZE_POR_CENTO = 1.5;

// Transformação lenta e leve da obra. A escala nunca fica abaixo de 1: não aparece borda.
export function useMovimento(movimento: Movimento = 'nenhum'): string | undefined {
  const quadro = useCurrentFrame();
  const { durationInFrames } = useVideoConfig();
  const t = interpolate(quadro, [0, Math.max(1, durationInFrames - 1)], [0, 1], CLAMP);
  if (movimento === 'aproximar') return `scale(${1 + APROXIMACAO * t})`;
  if (movimento === 'afastar') return `scale(${1 + APROXIMACAO * (1 - t)})`;
  if (movimento === 'nenhum') return undefined;
  const sentido = movimento === 'esquerda' ? 1 : -1;
  return `scale(${ESCALA_DO_DESLIZE}) translateX(${sentido * DESLIZE_POR_CENTO * (1 - 2 * t)}%)`;
}
