import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Apoio, Moldura, Regua } from './camadas.tsx';
import { Cena, Chapeu, Surge, useEntrada, useTela, useTempoDaCena } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem, type ImagemCarregada } from './imagem.ts';
import { TextoQueSobe } from './mascara.tsx';
import { medirMoldura } from './medidas_da_coluna.ts';
import { LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';
import { useObraNoCentro } from './obra_no_centro.ts';
import { leituraDaDefinicao } from '../leitura_das_cenas.ts';
import { ATRASO_DO_SIGNIFICADO, entradasDaDefinicao } from './tempos_das_cenas.ts';
import { filtroDoTom } from './tom.ts';

// Em 9:16, quanto a obra fica acima do centro com o cartão embaixo.
const RECUO_EM_PE = 0.2;

const Cartao: React.FC<{ params: PropsCena['params']; entradas: number[]; largura: number }> = ({ params, entradas, largura }) => {
  const tema = useTemaPerfil();
  const { u, deitado, minimo } = useTela();
  const [, emChapeu, emTermo, emTexto] = entradas;
  const [chapeu, termo, origem, significado, texto] = ['chapeu', 'termo', 'origem', 'significado', 'texto'].map((k) => txt(params, k));
  const interna = largura - 2 * 44 * u;
  const doQuadro = useEntrada()(emTermo);
  const letra = (valor: string, altura: number, maxima: number, larguraDaLetra: number) =>
    tamanhoQueCabe(valor, { largura: interna * 0.95, altura: altura * u, maxima: Math.max(maxima * u, minimo), minimo, entrelinha: 1.35, larguraDaLetra });
  return (
    <Surge em={chapeu ? emChapeu : emTermo} style={{ position: 'relative', width: largura, boxSizing: 'border-box', padding: `${(deitado ? 44 : 34) * u}px ${44 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', textAlign: 'left' }}>
      {/* O quadro só aparece com o termo: o rótulo pode vir antes, sem ele. */}
      <div style={{ position: 'absolute', inset: 0, zIndex: -1, opacity: doQuadro, background: 'rgba(22,20,18,.88)', border: `${1.5 * u}px solid rgba(212,168,87,.38)` }} />
      <Chapeu texto={chapeu} em={emChapeu} largura={interna} />
      <div style={{ fontFamily: tema.fonte_titulo, fontSize: letra(termo, 110, 80, LARGURA_DA_LETRA.titulo), lineHeight: 1.2, color: tema.destaque }}><TextoQueSobe texto={termo} em={emTermo} /></div>
      {origem ? <div style={{ fontFamily: tema.fonte_titulo, fontStyle: 'italic', fontSize: Math.max(34 * u, minimo), color: tema.texto_suave }}><TextoQueSobe texto={origem} em={emTermo} /></div> : null}
      <Regua em={emTermo} />
      {significado ? <div style={{ fontFamily: tema.fonte_titulo, fontSize: letra(significado, 200, 42, LARGURA_DA_LETRA.titulo), lineHeight: 1.35, marginBottom: texto ? 24 * u : 0 }}><TextoQueSobe texto={significado} em={emTermo + ATRASO_DO_SIGNIFICADO} /></div> : null}
      <Apoio texto={texto} em={emTexto} largura={interna} maximo={32} />
    </Surge>
  );
};

const Obra: React.FC<{ params: PropsCena['params']; imagem: ImagemCarregada; em: number; movimento: PropsCena['movimento'] }> = ({ params, imagem, em, movimento }) => {
  const tela = useTela();
  const e = useEntrada()(em, 18);
  const medida = medirMoldura(imagem.proporcao, { ...tela, alturaDaTela: tela.altura });
  // Em 9:16 o cartão precisa de mais da metade da área.
  const altura = tela.deitado ? medida.altura : Math.min(medida.altura, tela.area.height * 0.4);
  const largura = altura * medida.proporcao;
  return (
    <div style={{ flexShrink: 0, opacity: e }}>
      <Moldura imagem={imagem} largura={largura} altura={altura} filtro={filtroDoTom(params)} movimento={movimento} credito={txt(params, 'credito')} />
    </div>
  );
};

const EnsaioDefinicao: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const { u, deitado, area } = useTela();
  const imagem = useImagem(txt(params, 'imagem'));
  const tempo = useTempoDaCena(duracao);
  const entradas = entradasDaDefinicao(params, palavras, tempo);
  const emLinha = deitado && Boolean(imagem);
  const largura = emLinha ? Math.min(880 * u, area.width - 840 * u) : area.width * (deitado ? 0.66 : 1);
  const noCentro = useObraNoCentro(leituraDaDefinicao(params, palavras, tempo), tempo, movimento);
  const vao = (emLinha ? 80 : 30) * u;
  const deslocamento = emLinha
    ? `translateX(${noCentro.falta * (vao + largura) / 2}px)`
    : `translateY(${noCentro.falta * area.height * RECUO_EM_PE}px)`;
  return (
    <Cena style={{ flexDirection: emLinha ? 'row' : 'column', gap: vao }}>
      {imagem ? (
        <div style={{ flexShrink: 0, transform: deslocamento }}>
          <Obra params={params} imagem={imagem} em={entradas[0]} movimento={noCentro.movimento} />
        </div>
      ) : null}
      <Cartao params={params} entradas={entradas} largura={largura} />
    </Cena>
  );
};

export default comEntrada(EnsaioDefinicao);
