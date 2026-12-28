import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { quadroMandado, type PalavraDaCena } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { CLAMP, txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import { Cena, useAindaSozinho, useEntrada, useEntradas, useTela } from './comum.tsx';
import { CreditoSobreObra } from './camadas.tsx';
import { ColunaSobreObra, useColunaSobreObra } from './sombra.tsx';
import { entreCaixas, medirDueto, type Caixa } from './dueto_medidas.ts';
import { comEntrada } from './entrada.tsx';
import { useImagem, type ImagemCarregada } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { filtroDoTom } from './tom.ts';

const DURACAO_DO_CRESCIMENTO_S = 1.5;
const PRAZO_ANTES_DO_FIM_S = 0.7;

// `cresce` é null quando as duas ficam lado a lado até o fim.
function useTempos(params: PropsCena['params'], palavras: PalavraDaCena[], duracao: number) {
  const { fps } = useVideoConfig();
  const elemento = (k: string) => ({ texto: txt(params, k), quando: txt(params, `quando_${k}`) });
  const [emEsquerda, emEsqTexto, emDirTexto, emTitulo, emTexto] = useEntradas(
    [{ texto: txt(params, 'esq_imagem'), quando: txt(params, 'quando_esq_imagem'), noComeco: true }, elemento('esq_texto'), elemento('dir_texto'), elemento('final_titulo'), elemento('final_texto')],
    palavras,
    duracao,
  );
  const mandado = quadroMandado(txt(params, 'quando_cresce'), palavras);
  const cresce = mandado ?? (txt(params, 'final_titulo') ? emTitulo : null);
  const limite = duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps);
  const depois = (quadro: number, segundos: number) => Math.min(limite, Math.max(quadro, (cresce ?? 0) + Math.round(segundos * fps)));
  const emDireita = txt(params, 'dir_texto') ? emDirTexto : Math.round(duracao * 0.3);
  return { emEsquerda, emEsqTexto, emDireita, emDirTexto, cresce, emTitulo: depois(emTitulo, 1.2), emTexto: depois(emTexto, 1.9) };
}

// Os textos dos lados somem antes de a imagem da direita começar a passar por cima deles.
function useTextosDosLados(cresce: number | null): number {
  const quadro = useCurrentFrame();
  const { fps } = useVideoConfig();
  return cresce === null ? 1 : interpolate(quadro, [cresce - Math.round(0.35 * fps), cresce], [1, 0], CLAMP);
}

function useCrescimento(cresce: number | null): number {
  const quadro = useCurrentFrame();
  const { fps, durationInFrames } = useVideoConfig();
  if (cresce === null) return 0;
  const fim = Math.min(cresce + Math.round(DURACAO_DO_CRESCIMENTO_S * fps), durationInFrames - 1);
  return interpolate(quadro, [Math.min(cresce, fim - 1), fim], [0, 1], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
}

// Antes de a segunda chegar, a primeira fica no centro: meia tela nunca fica vazia.
function useVindaDoCentro(emDireita: number, { imagem, texto }: { imagem: Caixa; texto: Caixa }): string {
  const tela = useTela();
  const falta = useAindaSozinho(emDireita);
  const x = tela.deitado ? tela.largura / 2 - (imagem.left + imagem.width / 2) : 0;
  const y = tela.deitado ? 0 : tela.area.top + tela.area.height / 2 - (imagem.top + texto.top + texto.height) / 2;
  return `translate(${x * falta}px, ${y * falta}px)`;
}

type PropsObra = { imagem: ImagemCarregada | null; caixa: Caixa; em: number; filtro: string; de: number; moldura: number };

const Obra: React.FC<PropsObra> = ({ imagem, caixa, em, filtro, de, moldura }) => {
  const tema = useTemaPerfil();
  const { u } = useTela();
  const e = useEntrada()(em, 18);
  if (!imagem) return null;
  return (
    <div style={{ position: 'absolute', ...caixa, boxSizing: 'border-box', overflow: 'hidden', border: moldura > 0 ? `${2 * u * moldura}px solid rgba(212,168,87,.38)` : undefined, boxShadow: `0 0 0 ${10 * u * moldura}px #141210, 0 0 0 ${11.5 * u * moldura}px rgba(212,168,87,.38), 0 ${30 * u}px ${90 * u}px rgba(0,0,0,.7)`, opacity: e, transform: `translateX(${(1 - e) * 300 * u * de}px)` }}>
      <ImgObrigatoria src={imagem.src} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: filtro }} />
    </div>
  );
};

const Legenda: React.FC<{ texto: string; caixa: Caixa; em: number; opacidade: number }> = ({ texto, caixa, em, opacidade }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  const tamanho = tamanhoQueCabe(texto, { largura: caixa.width * 0.95, altura: caixa.height, maxima: 56 * u, minimo, entrelinha: 1.12, larguraDaLetra: LARGURA_DA_LETRA.titulo });
  return (
    <div style={{ position: 'absolute', ...caixa, opacity: opacidade, fontFamily: tema.fonte_titulo, fontSize: tamanho, lineHeight: 1.12, textAlign: 'center' }}>
      <TextoQueSobe texto={texto} em={em} />
    </div>
  );
};

// Degradê e frase final, embaixo à esquerda da imagem que cresceu.
const Final: React.FC<{ params: PropsCena['params']; emTitulo: number; emTexto: number; parte: number }> = ({ params, emTitulo, emTexto, parte }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  const { largura } = useColunaSobreObra();
  const linha = (texto: string, maxima: number) =>
    tamanhoQueCabe(texto, { largura: largura * 0.95, altura: maxima * 2.3 * u, maxima: maxima * u, minimo, entrelinha: 1.12, larguraDaLetra: LARGURA_DA_LETRA.titulo });
  const [titulo, texto] = [txt(params, 'final_titulo'), txt(params, 'final_texto')];
  return (
    <div style={{ opacity: parte }}>
      <ColunaSobreObra daBase em={Math.min(emTitulo, emTexto)} style={{ fontFamily: tema.fonte_titulo, lineHeight: 1.12 }}>
        <div style={{ fontSize: linha(titulo, 64), color: tema.texto_suave, marginBottom: 10 * u }}><TextoQueSobe texto={titulo} em={emTitulo} /></div>
        <div style={{ fontSize: linha(texto, 96) }}><TextoQueSobe texto={texto} em={emTexto} /></div>
      </ColunaSobreObra>
    </div>
  );
};

const EnsaioDueto: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const tela = useTela();
  const esquerda = useImagem(txt(params, 'esq_imagem'));
  const direita = useImagem(txt(params, 'dir_imagem'));
  const tempos = useTempos(params, palavras, duracao);
  const parte = useCrescimento(tempos.cresce);
  const dosLados = useTextosDosLados(tempos.cresce);
  const { esquerdo, direito } = medirDueto(tela);
  const doCentro = useVindaDoCentro(tempos.emDireita, esquerdo);
  const telaCheia = { left: 0, top: 0, width: tela.largura, height: tela.altura };
  const filtro = filtroDoTom(params);
  const credito = txt(params, 'credito');
  return (
    <Cena atras={
      <>
        <AbsoluteFill style={{ transform: doCentro }}>
          <Obra imagem={esquerda} caixa={esquerdo.imagem} em={tempos.emEsquerda} filtro={filtro} de={-1} moldura={1} />
          <Legenda texto={txt(params, 'esq_texto')} caixa={esquerdo.texto} em={tempos.emEsqTexto} opacidade={dosLados} />
        </AbsoluteFill>
        <Legenda texto={txt(params, 'dir_texto')} caixa={direito.texto} em={tempos.emDirTexto} opacidade={dosLados} />
        <Obra imagem={direita} caixa={entreCaixas(direito.imagem, telaCheia, parte)} em={tempos.emDireita} filtro={filtro} de={1} moldura={1 - parte} />
        {tempos.cresce !== null && (txt(params, 'final_titulo') || txt(params, 'final_texto')) ? <Final params={params} emTitulo={tempos.emTitulo} emTexto={tempos.emTexto} parte={parte} /> : null}
        <CreditoSobreObra texto={credito} direita={tela.largura - tela.area.left - tela.area.width} alto={tela.area.top / 3} />
      </>
    }>
      {null}
    </Cena>
  );
};

export default comEntrada(EnsaioDueto);
