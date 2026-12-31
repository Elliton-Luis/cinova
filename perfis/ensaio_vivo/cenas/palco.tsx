// A obra na tela toda, sem moldura, com a câmera andando por cima dela.
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { useFontesPerfis } from '../../_base/fontes.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import type { PontoDeCamera } from '../parametros.ts';
import { enquadrarCamera, LARGURA_DO_QUADRO, lerPontoNoTempo, limitarPonto } from './camera.ts';

export const PRETO = '#050403';
const QUADROS_DO_TREMOR = 12;
const DISSOLVE_A_ESQUERDA = 'linear-gradient(90deg, transparent 0, black 460px)';

export const estiloDaPintura = (altura: number, extra: CSSProperties = {}): CSSProperties =>
  ({ position: 'absolute', left: 0, top: 0, width: LARGURA_DO_QUADRO, height: altura, maxWidth: 'none', ...extra });

export const Pintura: React.FC<{ src: string; altura: number; style?: CSSProperties }> = ({ src, altura, style }) => (
  <ImgObrigatoria src={src} style={estiloDaPintura(altura, style)} />
);

type Props = {
  alturaDoQuadro: number;
  camera: PontoDeCamera[];
  duracao: number;
  esquerdaLivre?: boolean;
  tremorEm?: number; // quadro do impacto
  forcaDoTremor?: number;
  children: ReactNode;
};

export const Palco: React.FC<Props> = ({ alturaDoQuadro, camera, duracao, esquerdaLivre, tremorEm, forcaDoTremor = 16, children }) => {
  useFontesPerfis();
  const quadro = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const desde = tremorEm === undefined ? -1 : quadro - tremorEm;
  const forca = desde >= 0 && desde < QUADROS_DO_TREMOR ? forcaDoTremor * (1 - desde / QUADROS_DO_TREMOR) : 0;
  const tremor = { x: (random(`tremor_x${quadro}`) - 0.5) * forca, y: (random(`tremor_y${quadro}`) - 0.5) * forca };
  const tela = { largura: width, altura: height };
  const pontos = camera.map((p) => limitarPonto(p, alturaDoQuadro, tela, { esquerdaLivre }));
  const ponto = lerPontoNoTempo(pontos, quadro / Math.max(1, duracao - 1), duracao / fps);
  const { escala, esquerda, topo } = enquadrarCamera(ponto, alturaDoQuadro, tela, { esquerdaLivre, tremor });
  const mascara = esquerdaLivre ? { maskImage: DISSOLVE_A_ESQUERDA, WebkitMaskImage: DISSOLVE_A_ESQUERDA } : {};
  return (
    <AbsoluteFill style={{ overflow: 'hidden' }}>
      <div style={{ position: 'absolute', left: 0, top: 0, width: LARGURA_DO_QUADRO, height: alturaDoQuadro, transformOrigin: '0 0', transform: `translate(${esquerda}px,${topo}px) scale(${escala})`, ...mascara }}>
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const Vinheta: React.FC = () => (
  <AbsoluteFill style={{ background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,.55) 100%)' }} />
);
