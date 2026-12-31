// A área da pintura racha e cai, e o fundo sem a figura aparece.
import { useMemo } from 'react';
import { interpolate, useCurrentFrame } from 'remotion';
import { CLAMP } from '../../_base/params.ts';
import type { Posicao } from '../parametros.ts';
import { Brilho } from './brilho.tsx';
import { Cacos } from './cacos.tsx';
import { LARGURA_DO_QUADRO } from './camera.ts';
import { medirCaixa, partirArea, type Vertice } from './fragmentos.ts';
import { Pintura } from './palco.tsx';
import { Poeira, Raios } from './particulas.tsx';

const ANTES_DE_RACHAR = 6;

type Props = { src: string; fundo: string; altura: number; area: Posicao[]; quando: number; brilho: boolean };

export const Quebra: React.FC<Props> = ({ src, fundo, altura, area, quando, brilho }) => {
  const quadro = useCurrentFrame();
  const vertices = area.map((p): Vertice => [p.x * LARGURA_DO_QUADRO, p.y * altura]);
  const caixa = medirCaixa(vertices);
  const chave = JSON.stringify(vertices);
  const pedacos = useMemo(() => partirArea(JSON.parse(chave) as Vertice[], 6, 6, 'quebra'), [chave]);
  const centro = caixa.x + caixa.largura / 2;
  const meio = caixa.y + caixa.altura / 2;
  // A luz começa com a cena e cresce até a quebra.
  const cheia = Math.max(2, quando - 12);
  const luz = interpolate(quadro, [0, cheia / 2, cheia, Math.max(cheia + 1, quando), quando + 10], [0.3, 0.65, 1, 1, 0], CLAMP);
  const inteira = quadro < quando - ANTES_DE_RACHAR;
  return (
    <>
      <Pintura src={inteira ? src : fundo} altura={altura} />
      {brilho ? <Raios x={centro} y={meio} tamanho={1150} forca={luz * 0.6} /> : null}
      <Poeira inicio={quando} x={centro} y={meio} largura={caixa.largura} cor="rgba(128,92,58,.75)" />
      {inteira ? null : (
        <Cacos src={src} altura={altura} pedacos={pedacos} inicio={quando} centro={centro} forca={1.7} semente="quebra"
          atraso={(_x, y, sorte) => ((caixa.y + caixa.altura - y) / caixa.altura) * 6 + sorte * 4} />
      )}
      {brilho && quadro < quando + 2 ? <Brilho src={src} area={area} altura={altura} forca={luz} /> : null}
    </>
  );
};
