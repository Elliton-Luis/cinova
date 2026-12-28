import { txt, type PropsCena } from '../../_base/params.ts';
import { useEntradas } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem } from './imagem.ts';
import { ImagemCheia } from './imagem_cheia.tsx';
import { ImagemInteira } from './imagem_inteira.tsx';

const EnsaioImagem: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const imagem = useImagem(txt(params, 'imagem'));
  const elemento = (k: string, valor: string, noComeco = false) => ({ texto: valor, quando: txt(params, `quando_${k}`), noComeco });
  const de = (k: string, noComeco = false) => elemento(k, txt(params, k), noComeco);
  // Sem título, a faixa é o título; sem imagem, ela é o que a tela mostra no começo.
  const faixaAbre = !txt(params, 'titulo') && !txt(params, 'imagem');
  const entradas = useEntradas(
    [de('imagem', true), de('chapeu', true), de('titulo', true), de('texto'), de('faixa', faixaAbre), elemento('termo', txt(params, 'termo') || txt(params, 'significado')), de('carimbo')],
    palavras,
    duracao,
  );
  const props = { params, imagem, entradas, movimento };
  // Sem imagem não há o que cobrir a tela: a cena mostra os textos ao centro.
  if (imagem && txt(params, 'modo') === 'cheia') return <ImagemCheia {...props} imagem={imagem} />;
  return <ImagemInteira {...props} />;
};

export default comEntrada(EnsaioImagem);
