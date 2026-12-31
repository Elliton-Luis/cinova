// O recorte fica no lugar, e o mundo novo acende atrás dele.
import { AbsoluteFill, interpolate, random, useCurrentFrame, useVideoConfig } from 'remotion';
import { useTempoDaCena } from '../../ensaio_escuro/cenas/comum.tsx';
import { useImagem, type ImagemCarregada } from '../../ensaio_escuro/cenas/imagem.ts';
import { CLAMP, txt, type PropsCena } from '../../_base/params.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import { lerAureola, lerCamera, type PontoDeCamera } from '../parametros.ts';
import { temposDaTroca } from '../tempos.ts';
import { Aureola } from './aureola.tsx';
import { CAMERA_PADRAO, LARGURA_DO_QUADRO } from './camera.ts';
import { Palco, Pintura, PRETO, Vinheta } from './palco.tsx';
import { Raios } from './particulas.tsx';
import { BlocoDeTexto, Credito, Titulo, useVisivel } from './textos.tsx';

const ACENDE_S = [0.2, 2.2];
const BORDA_SUAVE = 'radial-gradient(ellipse 62% 72% at 50% 46%, black 62%, transparent 100%)';

// O mundo novo cobre o quadro do recorte, centrado.
function cobrirQuadro(mundo: ImagemCarregada, altura: number) {
  const propria = LARGURA_DO_QUADRO / mundo.proporcao;
  const escala = Math.max(1, altura / propria);
  const [largura, alta] = [LARGURA_DO_QUADRO * escala, propria * escala];
  return { left: (LARGURA_DO_QUADRO - largura) / 2, top: (altura - alta) / 2, width: largura, height: alta };
}

const Titulos: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const tempos = temposDaTroca(params, palavras, useTempoDaCena(duracao));
  const visivel = useVisivel(duracao);
  const [titulo, final] = [txt(params, 'titulo'), txt(params, 'titulo_final')];
  const destaque = txt(params, 'destaque');
  const doPrimeiro = titulo ? visivel(tempos.titulo - 2, final ? tempos.tituloFinal : duracao) : 0;
  const doFinal = final ? visivel(tempos.tituloFinal - 2) : 0;
  if (!titulo && !final) return null;
  return (
    <BlocoDeTexto lado="baixo" forca={Math.max(doPrimeiro, doFinal)}>
      <div style={{ display: 'grid', justifyItems: 'center' }}>
        {titulo ? <div style={{ gridArea: '1 / 1', alignSelf: 'end', opacity: doPrimeiro }}><Titulo texto={titulo} em={tempos.titulo} destaque={destaque} lado="baixo" /></div> : null}
        {final ? <div style={{ gridArea: '1 / 1', alignSelf: 'end', opacity: doFinal }}><Titulo texto={final} em={tempos.tituloFinal} destaque={destaque} lado="baixo" /></div> : null}
      </div>
    </BlocoDeTexto>
  );
};

const VivoTroca: React.FC<PropsCena> = (props) => {
  const { params, duracao, palavras = [] } = props;
  const mundo = useImagem(txt(params, 'imagem'));
  const recorte = useImagem(txt(params, 'recorte'));
  const tempos = temposDaTroca(params, palavras, useTempoDaCena(duracao));
  const quadro = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!mundo) return <AbsoluteFill style={{ background: PRETO }} />;
  const altura = LARGURA_DO_QUADRO / (recorte ?? mundo).proporcao;
  const caixa = cobrirQuadro(mundo, altura);
  const aceso = interpolate(quadro, ACENDE_S.map((s) => s * fps), [0, 1], CLAMP);
  const pulso = 0.93 + 0.07 * Math.sin(quadro / 5) * random(`pulso${Math.floor(quadro / 3)}`);
  const ponto = lerAureola(params);
  const centro = ponto && { x: caixa.left + ponto.x * caixa.width, y: caixa.top + ponto.y * caixa.height, raio: ponto.raio * caixa.width };
  const desenhado = interpolate(quadro, [tempos.aureola, tempos.aureola + fps], [0, 1], CLAMP);
  const escrita = lerCamera(params);
  const aoRosto: PontoDeCamera[] = centro
    ? [CAMERA_PADRAO[1], { x: centro.x / LARGURA_DO_QUADRO, y: (centro.y + altura * 0.12) / altura, zoom: 1.5 }]
    : [CAMERA_PADRAO[1], CAMERA_PADRAO[0]];
  return (
    <AbsoluteFill style={{ background: PRETO }}>
      <Palco alturaDoQuadro={altura} duracao={duracao} camera={escrita.length ? escrita : aoRosto}>
        <ImgObrigatoria src={mundo.src} style={{ position: 'absolute', maxWidth: 'none', ...caixa, opacity: aceso, filter: `brightness(${(0.5 + 0.65 * aceso) * pulso})`, maskImage: BORDA_SUAVE, WebkitMaskImage: BORDA_SUAVE }} />
        <Raios x={centro?.x ?? LARGURA_DO_QUADRO / 2} y={altura * 0.66} tamanho={1250} forca={aceso * 0.42 * pulso} />
        {centro ? <Aureola {...centro} desenhado={desenhado} /> : null}
        {recorte ? <Pintura src={recorte.src} altura={altura} style={{ filter: `brightness(${1 + aceso * 0.25}) drop-shadow(0 0 ${14 * aceso}px rgba(255,170,70,${0.75 * aceso}))` }} /> : null}
      </Palco>
      <Vinheta />
      <Titulos {...props} />
      <Credito texto={txt(params, 'credito')} />
    </AbsoluteFill>
  );
};

export default VivoTroca;
