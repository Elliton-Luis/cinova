import { useContext } from 'react';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { ContextoComSelo } from '../../_base/tela.ts';
import { Apoio, BORDA_DA_MOLDURA, Moldura, Significado } from './camadas.tsx';
import { Carimbo } from './carimbo.tsx';
import { Cena, Chapeu, useEntrada, useTela } from './comum.tsx';
import type { ImagemCarregada } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { lerTextosDaImagem } from './textos_da_imagem.ts';
import { filtroDoTom } from './tom.ts';

export type PropsDaImagem = { params: PropsCena['params']; imagem: ImagemCarregada | null; entradas: number[]; movimento: PropsCena['movimento'] };
type PropsInteira = PropsDaImagem & { falta?: number }; // 1 com a obra ainda no centro
type TextosDaImagem = ReturnType<typeof lerTextosDaImagem>;

const Textos: React.FC<{ t: TextosDaImagem; largura: number; alinhar: 'left' | 'center' }> = ({ t, largura, alinhar }) => {
  const tema = useTemaPerfil();
  const { u, minimo } = useTela();
  const tamanho = tamanhoQueCabe(t.titulo.conteudo, { largura: largura * 0.94, altura: 220 * u, maxima: 76 * u, minimo, entrelinha: 1.16, larguraDaLetra: LARGURA_DA_LETRA.titulo });
  return (
    <div style={{ width: largura, display: 'flex', flexDirection: 'column', alignItems: alinhar === 'left' ? 'flex-start' : 'center', textAlign: alinhar }}>
      <Chapeu texto={t.chapeu.conteudo} em={t.chapeu.em} largura={largura} />
      {t.titulo.conteudo ? <div style={{ fontFamily: tema.fonte_titulo, fontSize: tamanho, lineHeight: 1.16, width: '100%', marginBottom: t.apoio.conteudo ? 14 * u : 0 }}><TextoQueSobe texto={t.titulo.conteudo} em={t.titulo.em} /></div> : null}
      <Apoio texto={t.apoio.conteudo} em={t.apoio.em} largura={largura} maximo={34} />
      <Significado termo={t.termo} significado={t.significado} em={t.emTermo} largura={largura} />
    </div>
  );
};

// Altura que os textos pedem abaixo da obra, para ela ficar com o resto da área.
function medirReserva(t: TextosDaImagem, u: number): number {
  return ((t.chapeu.conteudo ? 56 : 0) + (t.titulo.conteudo ? 100 : 0) + (t.apoio.conteudo ? 60 : 0) + (t.termo || t.significado ? 130 : 0)) * u;
}

// Na base da obra, o carimbo para acima do crédito, mesmo em duas linhas.
const ALTURA_DO_CREDITO = 100;

const Obra: React.FC<Omit<PropsDaImagem, 'imagem'> & { imagem: ImagemCarregada; alturaMaxima: number; larguraMaxima: number }> = ({ params, imagem, entradas, movimento, alturaMaxima, larguraMaxima }) => {
  const { u, area } = useTela();
  const e = useEntrada()(entradas[0], 18);
  // O selo ocupa o meio ou o alto da obra: com ele, o carimbo vai para a base.
  const comSelo = useContext(ContextoComSelo);
  const bordas = 2 * BORDA_DA_MOLDURA * u;
  const altura = Math.min(alturaMaxima - bordas, (larguraMaxima - bordas) / imagem.proporcao);
  const largura = altura * imagem.proporcao;
  return (
    <div style={{ position: 'relative', flexShrink: 0, opacity: e }}>
      <Moldura imagem={imagem} largura={largura} altura={altura} filtro={filtroDoTom(params)} movimento={movimento} credito={txt(params, 'credito')} />
      {/* A faixa do carimbo é mais larga que a imagem estreita, para ele não encolher demais. */}
      <div style={{ position: 'absolute', top: 0, bottom: comSelo && txt(params, 'credito') ? ALTURA_DO_CREDITO * u : 0, left: '50%', width: area.width * 0.6, marginLeft: -area.width * 0.3, display: 'flex', alignItems: comSelo ? 'flex-end' : 'center', justifyContent: 'center' }}>
        <Carimbo texto={txt(params, 'carimbo')} em={entradas[6]} largura={Math.min(area.width * 0.6, 900 * u)} maximo={130} />
      </div>
    </div>
  );
};

export const ImagemInteira: React.FC<PropsInteira> = (props) => {
  const { u, deitado, area } = useTela();
  const t = lerTextosDaImagem(props.params, props.entradas);
  const camadas = [t.titulo.conteudo, t.apoio.conteudo, t.termo || t.significado, t.chapeu.conteudo].filter(Boolean).length;
  // Em 16:9 com duas camadas de texto ou mais, a obra fica ao lado e continua grande.
  const aoLado = deitado && camadas > 1 && Boolean(props.imagem);
  const credito = txt(props.params, 'credito') ? 50 * u : 0;
  const alturaMaxima = area.height - credito - (aoLado ? 0 : medirReserva(t, u) + (camadas ? 30 * u : 0));
  const vao = (aoLado ? 90 : 30) * u;
  const larguraDoTexto = aoLado ? area.width * 0.42 : area.width * (deitado ? 0.8 : 0.96);
  const falta = props.falta ?? 0;
  const deslocamento = aoLado ? `translateX(${falta * (vao + larguraDoTexto) / 2}px)` : `translateY(${falta * (vao + medirReserva(t, u)) / 2}px)`;
  return (
    <Cena style={{ flexDirection: aoLado ? 'row' : 'column', gap: vao }}>
      {props.imagem ? (
        <div style={{ flexShrink: 0, transform: deslocamento }}>
          <Obra {...props} imagem={props.imagem} alturaMaxima={alturaMaxima} larguraMaxima={aoLado ? area.width * 0.48 : area.width} />
        </div>
      ) : null}
      {camadas ? <Textos t={t} largura={larguraDoTexto} alinhar={aoLado ? 'left' : 'center'} /> : null}
      {props.imagem ? null : <Carimbo texto={t.carimbo.conteudo} em={t.carimbo.em} largura={area.width * 0.7} maximo={120} />}
    </Cena>
  );
};
