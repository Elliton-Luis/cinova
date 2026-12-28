// Peças do visual editorial: régua dourada, apoio, significado, painel de texto e moldura.
import type { CSSProperties, ReactNode } from 'react';
import type { Movimento } from '../../../engine/roteiro/movimento.ts';
import { useTemaPerfil } from '../../_base/params.ts';
import { ImgObrigatoria } from '../../_base/midia.ts';
import { Surge, useEntrada, useTela } from './comum.tsx';
import type { ImagemCarregada } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { useMovimento } from './movimento_da_obra.ts';

export const BORDA_DA_MOLDURA = 16; // respiro e fio da moldura dupla, em cada lado

export const Regua: React.FC<{ em: number }> = ({ em }) => {
  const tema = useTemaPerfil();
  const { u } = useTela();
  const e = useEntrada()(em, 18);
  return <div style={{ width: 138 * u * e, height: 3 * u, flexShrink: 0, background: tema.destaque, margin: `${24 * u}px 0` }} />;
};

export const Apoio: React.FC<{ texto: string; em: number; largura: number; maximo?: number }> = ({ texto, em, largura, maximo = 36 }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  if (!texto) return null;
  const tamanho = tamanhoQueCabe(texto, { largura, altura: 200 * u, maxima: Math.max(maximo * u, minimo), minimo, entrelinha: 1.45, larguraDaLetra: LARGURA_DA_LETRA.corpo });
  return (
    <Surge em={em} style={{ fontFamily: tema.fonte_corpo, fontSize: tamanho, lineHeight: 1.45, color: tema.texto_suave, maxWidth: largura }}>
      <TextoQueSobe texto={texto} em={em} />
    </Surge>
  );
};

export const Significado: React.FC<{ termo: string; significado: string; em: number; largura: number }> = ({ termo, significado, em, largura }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  if (!termo && !significado) return null;
  return (
    <Surge em={em} style={{ maxWidth: largura, boxSizing: 'border-box', marginTop: 28 * u, padding: `${4 * u}px 0 ${4 * u}px ${24 * u}px`, borderLeft: `${3 * u}px solid ${tema.destaque}`, textAlign: 'left' }}>
      {termo ? <div style={{ fontFamily: tema.fonte_titulo, fontStyle: 'italic', fontSize: Math.max(40 * u, minimo), lineHeight: 1.3, color: tema.destaque }}><TextoQueSobe texto={termo} em={em} /></div> : null}
      {significado ? <div style={{ fontFamily: tema.fonte_corpo, fontSize: Math.max(32 * u, minimo), lineHeight: 1.4 }}><TextoQueSobe texto={significado} em={em} /></div> : null}
    </Surge>
  );
};

export const Credito: React.FC<{ texto: string; style?: CSSProperties }> = ({ texto, style }) => {
  const tema = useTemaPerfil();
  const { pequeno } = useTela();
  if (!texto) return null;
  return <div style={{ fontFamily: tema.fonte_corpo, fontSize: pequeno, lineHeight: 1.35, letterSpacing: '0.08em', textTransform: 'uppercase', color: tema.texto_suave, ...style }}>{texto}</div>;
};

const LARGURA_DA_MAIUSCULA = 0.75; // em partes da letra, já com o espaço entre letras
const SUMICO_ABAIXO_DO_CREDITO = 130;

// Sobre a obra, um degradê reto de lado a lado: serve ao crédito e ao nome do canal, sem borda nem mancha.
export const CreditoSobreObra: React.FC<{ texto: string; direita: number; alto: number }> = ({ texto, direita, alto }) => {
  const { u, pequeno, largura } = useTela();
  if (!texto) return null;
  const maxima = largura - 2 * direita;
  const linhas = Math.ceil((texto.length * pequeno * LARGURA_DA_MAIUSCULA) / maxima);
  const ate = alto + linhas * 1.35 * pequeno;
  return (
    <>
      <div style={{ position: 'absolute', left: 0, right: 0, top: 0, height: ate + SUMICO_ABAIXO_DO_CREDITO * u, background: `linear-gradient(180deg, rgba(12,11,10,.88) 0px, rgba(12,11,10,.84) ${ate}px, rgba(12,11,10,0) 100%)` }} />
      <Credito texto={texto} style={{ position: 'absolute', right: direita, top: alto, maxWidth: maxima, textAlign: 'right' }} />
    </>
  );
};

type PropsMoldura = {
  imagem: ImagemCarregada;
  largura: number; // da obra, sem a moldura
  altura: number;
  filtro: string;
  movimento?: Movimento;
  credito?: string;
  children?: ReactNode; // desenhado sobre a obra
};

export const Moldura: React.FC<PropsMoldura> = ({ imagem, largura, altura, filtro, movimento, credito = '', children }) => {
  const { u, deitado, area } = useTela();
  const transform = useMovimento(movimento);
  // Em 9:16 a obra é estreita: o crédito usa a largura da área para não virar uma coluna.
  const larguraDoCredito = deitado ? largura + 2 * BORDA_DA_MOLDURA * u : area.width;
  return (
    <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
    <div style={{ padding: (BORDA_DA_MOLDURA - 2) * u, background: '#141210', border: `${2 * u}px solid rgba(212,168,87,.38)`, boxShadow: `0 ${24 * u}px ${60 * u}px rgba(0,0,0,.72)` }}>
      <div style={{ position: 'relative', width: largura, height: altura, overflow: 'hidden' }}>
        <ImgObrigatoria src={imagem.src} style={{ width: '100%', height: '100%', objectFit: 'cover', filter: filtro, transform }} />
        {children}
      </div>
    </div>
      <Credito texto={credito} style={{ marginTop: 10 * u, width: larguraDoCredito, textAlign: 'center' }} />
    </div>
  );
};
