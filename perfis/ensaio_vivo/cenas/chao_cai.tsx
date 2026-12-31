// Tudo abaixo do horizonte cai, o céu apaga e só o recorte fica, firme no escuro.
import { useMemo } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { CLAMP } from '../../_base/params.ts';
import { Cacos } from './cacos.tsx';
import { LARGURA_DO_QUADRO } from './camera.ts';
import { partirArea } from './fragmentos.ts';
import { Pintura } from './palco.tsx';
import { Poeira } from './particulas.tsx';

const ANTES_DE_RACHAR = 6;

type Props = { src: string; fundo: string; recorte: string; altura: number; horizonte: number; quando: number };

export const ChaoCai: React.FC<Props> = ({ src, fundo, recorte, altura, horizonte, quando }) => {
  const quadro = useCurrentFrame();
  const y = horizonte * altura;
  const pedacos = useMemo(
    () => partirArea([[0, y], [LARGURA_DO_QUADRO, y], [LARGURA_DO_QUADRO, altura], [0, altura]], 11, 6, 'chao'),
    [y, altura],
  );
  const inteira = quadro < quando - ANTES_DE_RACHAR;
  const ceu = interpolate(quadro, [quando + 2, quando + 24], [1, 0], CLAMP);
  return (
    <>
      {inteira ? <Pintura src={src} altura={altura} /> : (
        <Pintura src={fundo} altura={altura} style={{ clipPath: `inset(0 0 ${altura - y - 4}px 0)`, opacity: ceu, filter: `brightness(${interpolate(quadro, [quando, quando + 20], [1, 0.35], CLAMP)})` }} />
      )}
      {inteira ? null : (
        <Cacos src={fundo} altura={altura} pedacos={pedacos} inicio={quando} centro={LARGURA_DO_QUADRO / 2} forca={1.5} semente="chao"
          atraso={(x, _y, sorte) => Math.abs(x - LARGURA_DO_QUADRO / 2) * 0.011 + sorte * 7} />
      )}
      <Poeira inicio={quando} x={LARGURA_DO_QUADRO / 2} y={(y + altura) / 2} largura={LARGURA_DO_QUADRO * 0.9} cor="rgba(94,76,52,.7)" />
      <Pintura src={recorte} altura={altura} />
    </>
  );
};
