import { interpolate, spring, useCurrentFrame, useVideoConfig } from 'remotion';
import { CLAMP, useTemaPerfil } from '../../_base/params.ts';
import { useTela } from './comum.tsx';
import { INCLINACAO_DO_CARIMBO_GRAUS, medirCarimbo } from './medidas_do_carimbo.ts';

// Fica no fluxo, com folga para a inclinação e a batida: nunca cobre o texto ao lado.
export const Carimbo: React.FC<{ texto: string; em: number; largura: number; maximo?: number }> = ({
  texto,
  em,
  largura,
  maximo = 96,
}) => {
  const quadro = useCurrentFrame() - em;
  const { fps } = useVideoConfig();
  const tema = useTemaPerfil();
  const { u } = useTela();
  if (!texto) return null;
  const { tamanho } = medirCarimbo(texto, largura, maximo * u);
  const batida = spring({ frame: quadro, fps, config: { damping: 15, stiffness: 240, mass: 0.6 } });
  const cor = tema.destaque_secundario ?? tema.destaque;
  return (
    <div style={{ margin: `${largura * 0.04}px 0 ${8 * u}px`, transform: `rotate(${INCLINACAO_DO_CARIMBO_GRAUS}deg) scale(${interpolate(batida, [0, 1], [1.25, 1])})`, opacity: interpolate(quadro, [0, 3], [0, 0.96], CLAMP) }}>
      <div style={{ fontFamily: tema.fonte_numero, fontSize: tamanho, lineHeight: 1, color: cor, border: `${tamanho / 15}px solid ${cor}`, padding: `${tamanho * 0.16}px ${tamanho * 0.26}px ${tamanho * 0.06}px`, whiteSpace: 'nowrap', background: 'rgba(13,10,9,.72)', textShadow: 'none' }}>
        {texto}
      </div>
    </div>
  );
};
