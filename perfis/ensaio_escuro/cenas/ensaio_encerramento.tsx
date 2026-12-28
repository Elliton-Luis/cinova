import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import { Regua } from './camadas.tsx';
import { Cena, Surge, useEntradas, useTela } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';

const EnsaioEncerramento: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const tema = useTemaPerfil();
  const { u, area, minimo } = useTela();
  const marca = useImagem(txt(params, 'imagem'));
  const titulo = txt(params, 'titulo');
  const [emMarca, emTitulo] = useEntradas(
    [
      { texto: txt(params, 'imagem'), quando: txt(params, 'quando_imagem'), noComeco: true },
      { texto: titulo, quando: txt(params, 'quando_titulo'), noComeco: true },
    ],
    palavras,
    duracao,
  );
  const tamanho = tamanhoQueCabe(titulo, { largura: area.width * 0.94, altura: 260 * u, maxima: 88 * u, minimo, entrelinha: 1.3, larguraDaLetra: 0.86 });
  return (
    <Cena>
      <Surge em={emTitulo} style={{ width: 16 * u, height: 16 * u, flexShrink: 0, background: tema.destaque, rotate: '45deg', marginBottom: 40 * u }}>{null}</Surge>
      {marca ? (
        <Surge em={emMarca} style={{ marginBottom: 56 * u }}>
          {/* A marca do canal nunca recebe o tom das obras. */}
          <ImgObrigatoria src={marca.src} style={{ width: Math.min(320, 320 * marca.proporcao) * u, height: Math.min(320, 320 / marca.proporcao) * u, objectFit: 'contain' }} />
        </Surge>
      ) : null}
      <div style={{ fontFamily: tema.fonte_titulo, fontSize: tamanho, lineHeight: 1.3, letterSpacing: '0.18em', textTransform: 'uppercase', width: '100%' }}>
        <TextoQueSobe texto={titulo} em={emTitulo} />
      </div>
      <Regua em={emTitulo} />
    </Cena>
  );
};

export default comEntrada(EnsaioEncerramento);
