import { AbsoluteFill, interpolate, useCurrentFrame } from 'remotion';
import { useTempoDaCena } from '../../ensaio_escuro/cenas/comum.tsx';
import { useImagem } from '../../ensaio_escuro/cenas/imagem.ts';
import { CLAMP, txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { useTela } from '../../_base/tela.ts';
import { lerCamera } from '../parametros.ts';
import { temposDaDefinicaoViva } from '../tempos.ts';
import { CAMERA_AO_LADO, CAMERA_PADRAO, LARGURA_DO_QUADRO } from './camera.ts';
import { Palco, Pintura, PRETO, Vinheta } from './palco.tsx';
import { BlocoDeTexto, Credito, Rotulo, useVisivel } from './textos.tsx';

const LARGURA_DA_LETRA = 0.56;

const Cartao: React.FC<PropsCena & { termoEm: number; chapeuEm: number }> = ({ params, duracao, termoEm, chapeuEm }) => {
  const tema = useTemaPerfil();
  const quadro = useCurrentFrame();
  const visivel = useVisivel(duracao);
  const { u, deitado, largura } = useTela();
  const [termo, origem] = [txt(params, 'termo'), txt(params, 'origem')];
  const espaco = deitado ? 700 * u : largura - 140 * u;
  const tamanho = Math.min(116 * u, espaco / (Math.max(1, termo.length) * LARGURA_DA_LETRA));
  return (
    <BlocoDeTexto lado="esquerda" forca={visivel(Math.min(chapeuEm, termoEm))}>
      <Rotulo texto={txt(params, 'chapeu', 'Definição')} opacidade={visivel(chapeuEm)} />
      <div style={{ opacity: visivel(termoEm), fontFamily: tema.fonte_titulo, fontSize: tamanho, lineHeight: 1.08, color: tema.destaque }}>{termo}</div>
      {origem ? <div style={{ opacity: visivel(termoEm + 8), fontFamily: tema.fonte_titulo, fontStyle: 'italic', fontSize: 36 * u, color: tema.texto_suave, marginTop: 8 * u }}>{origem}</div> : null}
      <div style={{ width: interpolate(quadro, [termoEm + 10, termoEm + 28], [0, 170 * u], CLAMP), height: 3 * u, background: tema.destaque, margin: `${26 * u}px 0`, opacity: visivel(termoEm) }} />
      <div style={{ opacity: visivel(termoEm + 14), fontFamily: tema.fonte_titulo, fontSize: (deitado ? 48 : 50) * u, lineHeight: 1.28, textWrap: 'balance' }}>{txt(params, 'significado')}</div>
    </BlocoDeTexto>
  );
};

const VivoDefinicao: React.FC<PropsCena> = (props) => {
  const { params, duracao, palavras = [] } = props;
  const obra = useImagem(txt(params, 'imagem'));
  const tempos = temposDaDefinicaoViva(params, palavras, useTempoDaCena(duracao));
  const { deitado } = useTela();
  if (!obra) return <AbsoluteFill style={{ background: PRETO }} />;
  const altura = LARGURA_DO_QUADRO / obra.proporcao;
  const escrita = lerCamera(params);
  return (
    <AbsoluteFill style={{ background: PRETO }}>
      <Palco alturaDoQuadro={altura} duracao={duracao} camera={escrita.length ? escrita : deitado ? CAMERA_AO_LADO : CAMERA_PADRAO} esquerdaLivre={deitado}>
        <Pintura src={obra.src} altura={altura} style={{ filter: 'brightness(1.1)' }} />
      </Palco>
      <Vinheta />
      <Cartao {...props} termoEm={tempos.termo} chapeuEm={tempos.chapeu} />
      <Credito texto={txt(params, 'credito')} />
    </AbsoluteFill>
  );
};

export default VivoDefinicao;
