// O que as cenas têm em comum: cores, tempo, formato, a fonte pronta e a moldura de prancha.
import type { ReactNode } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { useFontePronta } from '../../../_base/fonte_pronta.ts';
import { useTemaPerfil } from '../../../_base/params.ts';
import { useTela } from '../../../_base/tela.ts';
import { coresDaObra } from './cores.ts';
import { formatoDaTela } from './mundo.ts';

export function useCena(duracao: number) {
  const { width, height, fps } = useVideoConfig();
  const t = useCurrentFrame() / fps;
  const fim = Math.max(1 / fps, (duracao - 1) / fps);
  const tema = useTemaPerfil();
  const f = formatoDaTela(width, height);
  const { minimo, pequeno, u } = useTela();
  // Vai e volta uma vez por cena: começa e termina parado no mesmo lugar.
  const vento = Math.sin((2 * Math.PI * t) / fim);
  return { t, fim, vento, tema, f, c: coresDaObra(tema), minimo, pequeno, u };
}

// Margem de desenho técnico com as marcas de centro.
function Moldura() {
  const { width, height } = useVideoConfig();
  const c = coresDaObra(useTemaPerfil());
  const m = Math.min(width, height) * 0.026;
  return (
    <svg width={width} height={height} style={{ position: 'absolute' }} fill="none" stroke={c.papel} opacity={0.5}>
      <rect x={m} y={m} width={width - 2 * m} height={height - 2 * m} strokeWidth={2} />
      <path d={`M${width / 2} ${m * 0.3} V${m * 1.7} M${width / 2} ${height - m * 0.3} V${height - m * 1.7} M${m * 0.3} ${height / 2} H${m * 1.7} M${width - m * 0.3} ${height / 2} H${width - m * 1.7}`} strokeWidth={2} />
    </svg>
  );
}

export function Prancha({ children }: { children: ReactNode }) {
  const pronta = useFontePronta('fonte-da-obra');
  const { ceu } = coresDaObra(useTemaPerfil());
  return (
    <AbsoluteFill style={{ background: ceu, overflow: 'hidden' }}>
      {pronta ? children : null}
      <Moldura />
    </AbsoluteFill>
  );
}
