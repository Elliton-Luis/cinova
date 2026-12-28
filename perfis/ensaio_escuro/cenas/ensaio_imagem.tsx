import { txt, type PropsCena } from '../../_base/params.ts';
import { useTempoDaCena } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem } from './imagem.ts';
import { ImagemCheia } from './imagem_cheia.tsx';
import { ImagemInteira } from './imagem_inteira.tsx';
import { useObraNoCentro } from './obra_no_centro.ts';
import { leituraDaImagem } from '../leitura_das_cenas.ts';
import { entradasDaImagem } from './tempos_das_cenas.ts';

const EnsaioImagem: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const imagem = useImagem(txt(params, 'imagem'));
  const tempo = useTempoDaCena(duracao);
  const entradas = entradasDaImagem(params, palavras, tempo);
  const noCentro = useObraNoCentro(leituraDaImagem(params, palavras, tempo), tempo, movimento);
  const props = { params, imagem, entradas, movimento: noCentro.movimento };
  // Sem imagem não há o que cobrir a tela: a cena mostra os textos ao centro.
  if (imagem && txt(params, 'modo') === 'cheia') return <ImagemCheia {...props} imagem={imagem} />;
  return <ImagemInteira {...props} falta={noCentro.falta} />;
};

export default comEntrada(EnsaioImagem);
