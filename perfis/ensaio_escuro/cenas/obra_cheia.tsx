// Obra que cobre a tela, no ponto de `foco` e no `zoom` pedidos.
import { AbsoluteFill } from 'remotion';
import { txt, type PropsCena } from '../../_base/params.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import { useEntrada, useTela } from './comum.tsx';
import { enquadrar, lerFoco, lerZoom } from '../../_base/enquadramento.ts';
import type { ImagemCarregada } from './imagem.ts';
import { useMovimento } from './movimento_da_obra.ts';
import { filtroDaTelaCheia } from './tom.ts';

type PropsObra = { params: PropsCena['params']; imagem: ImagemCarregada; em: number; movimento: PropsCena['movimento'] };

// Sem `quando_imagem` a obra aparece já no primeiro quadro: o corte para o detalhe é seco.
export const ObraCheia: React.FC<PropsObra> = ({ params, imagem, em, movimento }) => {
  const { largura, altura } = useTela();
  const e = useEntrada()(em, 18);
  const transform = useMovimento(movimento);
  const lugar = enquadrar(imagem.proporcao, largura, altura, lerFoco(txt(params, 'foco')), lerZoom(txt(params, 'zoom')));
  return (
    <AbsoluteFill style={{ opacity: txt(params, 'quando_imagem') ? e : 1, transform }}>
      <ImgObrigatoria src={imagem.src} style={{ position: 'absolute', maxWidth: 'none', ...lugar, filter: filtroDaTelaCheia(params, imagem.quaseBranca) }} />
    </AbsoluteFill>
  );
};
