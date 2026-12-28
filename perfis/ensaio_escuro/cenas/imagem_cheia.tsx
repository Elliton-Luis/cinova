import { AbsoluteFill } from 'remotion';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { useFontesPerfis } from '../../_base/fontes.ts';
import { Apoio, CreditoSobreObra, Significado } from './camadas.tsx';
import { ColunaSobreObra, Sombra, useColunaSobreObra } from './sombra.tsx';
import { Carimbo } from './carimbo.tsx';
import { Chapeu, useTela } from './comum.tsx';
import type { ImagemCarregada } from './imagem.ts';
import type { PropsDaImagem } from './imagem_inteira.tsx';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { lerTextosDaImagem } from './textos_da_imagem.ts';
import { ObraCheia } from './obra_cheia.tsx';

const Textos: React.FC<{ params: PropsCena['params']; entradas: number[]; em: number | null }> = ({ params, entradas, em }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  const { largura: coluna } = useColunaSobreObra();
  const t = lerTextosDaImagem(params, entradas);
  const tamanho = tamanhoQueCabe(t.titulo.conteudo, { largura: coluna * 0.95, altura: 260 * u, maxima: 96 * u, minimo, entrelinha: 1.14, larguraDaLetra: LARGURA_DA_LETRA.titulo });
  return (
    <ColunaSobreObra em={em}>
      <Chapeu texto={t.chapeu.conteudo} em={t.chapeu.em} largura={coluna} />
      {t.titulo.conteudo ? <div style={{ fontFamily: tema.fonte_titulo, fontSize: tamanho, lineHeight: 1.14, marginBottom: t.apoio.conteudo ? 16 * u : 0 }}><TextoQueSobe texto={t.titulo.conteudo} em={t.titulo.em} /></div> : null}
      <Apoio texto={t.apoio.conteudo} em={t.apoio.em} largura={coluna} />
      <Significado termo={t.termo} significado={t.significado} em={t.emTermo} largura={coluna} />
      {/* A caixa flexível impede a borda do carimbo de ir até o fim da coluna. */}
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-start' }}>
        <Carimbo texto={t.carimbo.conteudo} em={t.carimbo.em} largura={coluna * 0.8} maximo={100} />
      </div>
    </ColunaSobreObra>
  );
};

function primeiroTexto(params: PropsCena['params'], entradas: number[]): number | null {
  const t = lerTextosDaImagem(params, entradas);
  const escritos = [t.chapeu, t.titulo, t.apoio, { conteudo: t.termo || t.significado, em: t.emTermo }, t.carimbo].filter((l) => l.conteudo);
  return escritos.length ? Math.min(...escritos.map((l) => l.em)) : null;
}

export const ImagemCheia: React.FC<PropsDaImagem & { imagem: ImagemCarregada }> = ({ params, imagem, entradas, movimento }) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const { u, area, largura } = useTela();
  const credito = txt(params, 'credito');
  return (
    <AbsoluteFill style={{ background: tema.fundo, color: tema.texto, overflow: 'hidden' }}>
      <ObraCheia params={params} imagem={imagem} em={entradas[0]} movimento={movimento} />
      <Sombra em={primeiroTexto(params, entradas)} />
      <Textos params={params} entradas={entradas} em={primeiroTexto(params, entradas)} />
      <CreditoSobreObra texto={credito} direita={largura - area.left - area.width} alto={area.top} />
    </AbsoluteFill>
  );
};
