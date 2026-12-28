import { useVideoConfig } from 'remotion';
import { txt, type PropsCena } from '../../_base/params.ts';
import { comEntrada } from './entrada.tsx';
import { useImagem } from './imagem.ts';
import { ImagemCheia } from './imagem_cheia.tsx';
import { ImagemInteira } from './imagem_inteira.tsx';
import { entradasDaImagem } from './tempos_das_cenas.ts';

const EnsaioImagem: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const imagem = useImagem(txt(params, 'imagem'));
  const { fps } = useVideoConfig();
  const entradas = entradasDaImagem(params, palavras, { duracao, fps });
  const props = { params, imagem, entradas, movimento };
  // Sem imagem não há o que cobrir a tela: a cena mostra os textos ao centro.
  if (imagem && txt(params, 'modo') === 'cheia') return <ImagemCheia {...props} imagem={imagem} />;
  return <ImagemInteira {...props} />;
};

export default comEntrada(EnsaioImagem);
