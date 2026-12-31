// A tela: fundo com camada mais lenta, o mundo visto pela câmera e os textos por cima.
import type { ReactNode } from 'react';
import { AbsoluteFill, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { useFontePronta } from '../../../_base/fonte_pronta.ts';
import { useTemaPerfil } from '../../../_base/params.ts';
import { comCoresValidas } from '../../../_base/cor.ts';
import deFabrica from '../../perfil.json' with { type: 'json' };
import { coresAcesas, OPACIDADE_DAS_NUVENS } from './cores.ts';
import type { Camera } from './mundo.ts';

const VELOCIDADE_DO_FUNDO = 0.4;
const REPETE = { w: 2600, h: 2400 };

export function useCena() {
  const { width, height, fps } = useVideoConfig();
  const quadro = useCurrentFrame();
  const tema = comCoresValidas(useTemaPerfil(), deFabrica.tema);
  return { quadro, fps, t: quadro / fps, largura: width, altura: height, deitado: width > height, tema, c: coresAcesas(tema) };
}

const volta = (v: number, limite: number): number => ((v % limite) + limite) % limite;

// Nuvens e marcas chapadas que andam menos que a frente.
function Fundo({ camera }: { camera: Camera }) {
  const { largura, altura, c } = useCena();
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }} opacity={OPACIDADE_DAS_NUVENS}>
      {Array.from({ length: 16 }, (_, i) => {
        const x = volta((i % 4) * 660 + random(`fx${i}`) * 300 - camera.foco.x * VELOCIDADE_DO_FUNDO, REPETE.w) - 300;
        const y = volta(Math.floor(i / 4) * 600 + random(`fy${i}`) * 260 - camera.foco.y * VELOCIDADE_DO_FUNDO, REPETE.h) - 200;
        return i % 3 !== 2 ? (
          <path key={i} transform={`translate(${x} ${y}) scale(${0.7 + random(`fz${i}`) * 0.5})`} d="M-92 26 C-124 26 -124 -18 -90 -18 C-92 -52 -44 -66 -24 -40 C-8 -82 62 -70 60 -26 C106 -36 126 26 86 26 Z" fill={c.neutro} />
        ) : (
          <path key={i} transform={`translate(${x} ${y})`} d="M-16 0 H16 M0 -16 V16" stroke={c.neutroEscuro} strokeWidth={6} strokeLinecap="round" />
        );
      })}
    </svg>
  );
}

type Props = { camera: Camera; mundo?: ReactNode; children?: ReactNode };

export function Palco({ camera, mundo, children }: Props) {
  const { largura, altura, deitado, tema } = useCena();
  const pronta = useFontePronta('fonte-do-explicativo');
  const { foco, tela, z, mapa } = camera;
  // Em pé, o caminho vem de cima: ele some antes de chegar ao texto da estação.
  const mascara = deitado ? undefined : `linear-gradient(to bottom, rgba(0,0,0,${mapa ** 3}) 650px, black 760px)`;
  return (
    <AbsoluteFill style={{ background: tema.fundo, overflow: 'hidden' }}>
      <Fundo camera={camera} />
      {mundo ? (
        <AbsoluteFill style={{ maskImage: mascara }}>
          <svg width={largura} height={altura}>
            <g transform={`translate(${tela.x} ${tela.y}) scale(${z}) translate(${-foco.x} ${-foco.y})`}>{mundo}</g>
          </svg>
        </AbsoluteFill>
      ) : null}
      {pronta ? children : null}
    </AbsoluteFill>
  );
}
