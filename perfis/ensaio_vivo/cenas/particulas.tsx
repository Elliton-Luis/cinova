// Poeira do impacto e raios de luz.
import { interpolate, random, useCurrentFrame } from 'remotion';
import { CLAMP } from '../../_base/params.ts';

export const Poeira: React.FC<{ inicio: number; x: number; y: number; largura: number; cor: string; quantas?: number }> = ({ inicio, x, y, largura, cor, quantas = 24 }) => {
  const f = useCurrentFrame() - inicio;
  if (f < 0) return null;
  return (
    <>
      {Array.from({ length: quantas }, (_, i) => {
        const [r, s, u] = ['p', 'q', 'u'].map((k) => random(`${k}${inicio}_${i}`));
        const tamanho = 90 + 260 * r + f * (3 + 4 * s);
        return (
          <div key={i} style={{
            position: 'absolute', width: tamanho, height: tamanho, borderRadius: '50%',
            left: x + (s - 0.5) * (largura + f * 4) - tamanho / 2, top: y + (u - 0.5) * 260 + f * (1.5 + 2 * r) - tamanho / 2,
            background: `radial-gradient(circle, ${cor} 0%, transparent 65%)`,
            opacity: interpolate(f, [0, 8, 34 + 34 * r], [0, 0.42, 0], CLAMP),
          }} />
        );
      })}
    </>
  );
};

export const Raios: React.FC<{ x: number; y: number; forca: number; tamanho: number }> = ({ x, y, forca, tamanho }) => {
  const quadro = useCurrentFrame();
  if (forca <= 0) return null;
  const mascara = 'radial-gradient(circle, black 0%, rgba(0,0,0,.35) 35%, transparent 68%)';
  const cor = 'rgba(255,192,94,.55)';
  return (
    <div style={{
      position: 'absolute', left: x - tamanho, top: y - tamanho, width: tamanho * 2, height: tamanho * 2, opacity: forca, mixBlendMode: 'screen', filter: 'blur(9px)',
      background: `repeating-conic-gradient(from ${quadro * 0.18}deg, ${cor} 0deg, transparent 5deg, transparent 13deg, ${cor} 19deg, transparent 23deg)`,
      maskImage: mascara, WebkitMaskImage: mascara,
    }} />
  );
};
