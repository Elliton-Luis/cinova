import { AbsoluteFill } from 'remotion';
import { useImagem } from '../../ensaio_escuro/cenas/imagem.ts';
import { useTempoDaCena } from '../../ensaio_escuro/cenas/comum.tsx';
import { bool, txt, type PropsCena } from '../../_base/params.ts';
import { useTela } from '../../_base/tela.ts';
import { lerEfeito } from '../efeitos/registro.ts';
import { lerAlturaDoChao, lerCamera, lerPoligono } from '../parametros.ts';
import { temposDoQuadro } from '../tempos.ts';
import { CAMERA_AO_LADO, CAMERA_PADRAO, LARGURA_DO_QUADRO } from './camera.ts';
import { ChaoCai } from './chao_cai.tsx';
import { TelaDoEfeito } from './efeito.tsx';
import { Palco, Pintura, PRETO, Vinheta } from './palco.tsx';
import { Quebra } from './quebra.tsx';
import { BlocoDeTexto, Credito, Rotulo, Titulo, useVisivel, type Lado } from './textos.tsx';

const VivoQuadro: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const obra = useImagem(txt(params, 'imagem'));
  const recorte = useImagem(txt(params, 'recorte'));
  const fundo = useImagem(txt(params, 'fundo_limpo'));
  const tempos = temposDoQuadro(params, palavras, useTempoDaCena(duracao));
  const visivel = useVisivel(duracao);
  const { deitado } = useTela();
  if (!obra) return <AbsoluteFill style={{ background: PRETO }} />;
  const altura = LARGURA_DO_QUADRO / obra.proporcao;
  const lado: Lado = txt(params, 'lado') === 'esquerda' ? 'esquerda' : 'baixo';
  const aoLado = lado === 'esquerda' && deitado;
  const escrita = lerCamera(params);
  const escolhido = lerEfeito(params);
  const efeito = escolhido?.nome;
  const area = lerPoligono(txt(params, 'area'));
  const horizonte = lerAlturaDoChao(params);
  const quando = tempos.efeito ?? 0;
  const [chapeu, titulo] = [txt(params, 'chapeu'), txt(params, 'titulo')];
  // Sem o arquivo ou a área do efeito, a cena mostra a obra inteira.
  const camera = escolhido?.camera?.(escrita, params) ?? escrita;
  const desenhado = escolhido?.montar && (!txt(params, 'recorte') || recorte) && (!txt(params, 'fundo_limpo') || fundo);
  const pintura = desenhado ? (
    <TelaDoEfeito efeito={escolhido} altura={altura} imagem={obra.src} recorte={recorte?.src} fundo={fundo?.src} params={params} camera={escrita} inicio={quando} fim={tempos.fimDoEfeito ?? duracao} duracao={duracao} />
  ) : efeito === 'quebra' && fundo && area.length ? (
    <Quebra src={obra.src} fundo={fundo.src} altura={altura} area={area} quando={quando} brilho={bool(params, 'brilho')} />
  ) : efeito === 'chao_cai' && recorte && horizonte !== null ? (
    <ChaoCai src={obra.src} fundo={fundo?.src ?? obra.src} recorte={recorte.src} altura={altura} horizonte={horizonte} quando={quando} />
  ) : <Pintura src={obra.src} altura={altura} />;
  return (
    <AbsoluteFill style={{ background: PRETO }}>
      <Palco alturaDoQuadro={altura} duracao={duracao} camera={camera.length ? camera : aoLado ? CAMERA_AO_LADO : CAMERA_PADRAO} esquerdaLivre={aoLado} tremorEm={escolhido?.montar ? undefined : tempos.efeito ?? undefined}>
        {pintura}
      </Palco>
      <Vinheta />
      {chapeu || titulo ? (
        <BlocoDeTexto lado={lado} forca={visivel(Math.min(chapeu ? tempos.chapeu : duracao, titulo ? tempos.titulo : duracao))}>
          <Rotulo texto={chapeu} opacidade={visivel(tempos.chapeu)} />
          {titulo ? (
            <div style={{ opacity: visivel(tempos.titulo - 2) }}>
              <Titulo texto={titulo} em={tempos.titulo} destaque={txt(params, 'destaque')} risco={txt(params, 'risco')} emRisco={tempos.risco} lado={lado} />
            </div>
          ) : null}
        </BlocoDeTexto>
      ) : null}
      <Credito texto={txt(params, 'credito')} />
    </AbsoluteFill>
  );
};

export default VivoQuadro;
