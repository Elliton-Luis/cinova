// A thumb é um canvas 1280x720 pintado uma vez, mais o selo de carta quando há logo.
import { useEffect, useRef, useState } from 'react';
import { AbsoluteFill, continueRender, delayRender, staticFile } from 'remotion';
import type { DadosDaThumb } from '../../../engine/thumbs/tipos.ts';
import { carregarFontesPerfis } from '../fontes.ts';
import { abrirImagem, usePararSemMidia } from '../midia.ts';
import { CARTA, SeloDeCarta } from '../selo.tsx';
import { clarearAteLer } from './contraste.ts';
import { DESENHOS } from './estilos.ts';
import { ALTURA, granular, LARGURA } from './pincel.ts';

const LARGURA_DA_CARTA = 170;
const AFASTAMENTO = 36;

export type PropsDaThumb = { thumb: DadosDaThumb };

const abrir = (arquivo: string): Promise<HTMLImageElement> =>
  new Promise((pronto, falhou) => abrirImagem(staticFile(arquivo), pronto, () => falhou(new Error(arquivo))));

function ajustarCores(thumb: DadosDaThumb): DadosDaThumb {
  const { forte, claro, escuro } = thumb.cores;
  if (!thumb.ajustar_cor_forte) return thumb;
  return { ...thumb, cores: { ...thumb.cores, forte: clarearAteLer(forte, claro, escuro) } };
}

export const Thumb: React.FC<PropsDaThumb> = ({ thumb }) => {
  const tela = useRef<HTMLCanvasElement>(null);
  const parar = usePararSemMidia();
  const [espera] = useState(() => delayRender('thumb'));
  useEffect(() => {
    Promise.all([abrir(thumb.imagem), abrir('papel_velho.png'), carregarFontesPerfis()])
      .then(([obra, papel]) => {
        const pincel = tela.current!.getContext('2d', { willReadFrequently: true })!;
        DESENHOS[thumb.estilo]({ pincel, obra, papel, dados: ajustarCores(thumb), direita: thumb.params.lado === 'direita' });
        granular(pincel);
        continueRender(espera);
      })
      .catch((erro: Error) => parar('a imagem', erro.message));
  }, [thumb, espera, parar]);
  // O selo fica no alto, do lado oposto ao texto.
  const lado = thumb.params.lado === 'direita' ? { left: AFASTAMENTO } : { right: AFASTAMENTO };
  return (
    <AbsoluteFill>
      <canvas ref={tela} width={LARGURA} height={ALTURA} />
      {thumb.logo ? (
        <div style={{ position: 'absolute', top: AFASTAMENTO, ...lado, transform: 'rotate(4deg)' }}>
          <SeloDeCarta imagem={thumb.logo} id="thumb" u={LARGURA_DA_CARTA / CARTA.largura} />
        </div>
      ) : null}
    </AbsoluteFill>
  );
};
