import { quadroMandado } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Apoio, Moldura, Regua, Significado } from './camadas.tsx';
import { Carimbo } from './carimbo.tsx';
import { Cena, Chapeu, useEntrada, useTela, useTempoDaCena } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { useImagem, type ImagemCarregada } from './imagem.ts';
import { MarcaX, useEscurecimento, type PropsMarca } from './marca_x.tsx';
import { ajustarColuna, medirMoldura } from './medidas_da_coluna.ts';
import { temPalavrasDoDestaque } from './destaque.ts';
import { useObraNoCentro } from './obra_no_centro.ts';
import { leituraDaImagemTexto } from '../leitura_das_cenas.ts';
import { destaqueSolto, entradaDoDestaqueSolto, entradasDaImagemTexto } from './tempos_das_cenas.ts';
import { Frase } from './texto.tsx';
import { filtroDoTom } from './tom.ts';

type PropsObra = { params: PropsCena['params']; movimento: PropsCena['movimento']; imagem: ImagemCarregada; em: number; marca: PropsMarca | null; teto: number };

// Em 9:16, respiro, moldura e crédito entre a obra e a coluna, e a menor obra que ainda se vê.
const ENTRE_OBRA_E_COLUNA = 150;
const OBRA_MINIMA = 220;

const Obra: React.FC<PropsObra> = ({ params, movimento, imagem, em, marca, teto }) => {
  const tela = useTela();
  const e = useEntrada()(em, 18);
  const escuro = useEscurecimento(marca);
  const { altura, proporcao } = medirMoldura(imagem.proporcao, { ...tela, alturaDaTela: tela.altura }, teto);
  const largura = altura * proporcao;
  return (
    <div style={{ flexShrink: 0, opacity: e, transform: `translateY(${(1 - e) * 30 * tela.u}px)` }}>
      <Moldura imagem={imagem} largura={largura} altura={altura} filtro={filtroDoTom(params)} movimento={movimento} credito={txt(params, 'credito')}>
        {marca ? <MarcaX {...marca} largura={largura} altura={altura} escuro={escuro} /> : null}
      </Moldura>
    </div>
  );
};

const palavrasNoMesmoQuadro = (valor: string, inicio: number) =>
  valor.split(/\s+/).filter(Boolean).map((texto) => ({ texto, inicio }));

type Textos = { chapeu: string; titulo: string; texto: string; carimbo: string; destaque: string; solto: string; termo: string; significado: string };
type PropsColuna = Textos & {
  entradas: number[];
  emSolto: number;
  emLinha: boolean;
  largura: number;
  medidas: ReturnType<typeof ajustarColuna>;
};

const Coluna: React.FC<PropsColuna> = (p) => {
  const tema = useTemaPerfil();
  const [, emChapeu, emTitulo, emTexto, emTermo, , emCarimbo] = p.entradas;
  const { medidas } = p;
  return (
    <div style={{ width: p.largura, display: 'flex', flexDirection: 'column', alignItems: p.emLinha ? 'flex-start' : 'center', textAlign: p.emLinha ? 'left' : 'center' }}>
      <Chapeu texto={p.chapeu} em={emChapeu} largura={p.largura} />
      {p.titulo ? <Frase palavras={palavrasNoMesmoQuadro(p.titulo, emTitulo)} destaque={p.destaque} tamanho={medidas.tamanhoTitulo} style={{ lineHeight: 1.16, width: '100%' }} /> : null}
      {p.solto ? <Frase palavras={palavrasNoMesmoQuadro(p.solto, p.emSolto)} destaque={p.solto} tamanho={medidas.tamanhoSolto} style={{ lineHeight: 1.2, width: '100%' }} /> : null}
      {p.titulo || p.solto ? <Regua em={emTitulo} /> : null}
      {p.texto && temPalavrasDoDestaque(p.texto, p.destaque) ? (
        <Frase palavras={palavrasNoMesmoQuadro(p.texto, emTexto)} destaque={p.destaque} tamanho={medidas.tamanhoTexto} style={{ width: '100%', fontFamily: tema.fonte_corpo, lineHeight: 1.45, color: tema.texto_suave }} />
      ) : (
        <Apoio texto={p.texto} em={emTexto} largura={p.largura} />
      )}
      <Significado termo={p.termo} significado={p.significado} em={emTermo} largura={p.largura} />
      <Carimbo texto={p.carimbo} em={emCarimbo} largura={p.largura} maximo={medidas.maximoDoCarimbo} />
    </div>
  );
};

const EnsaioImagemTexto: React.FC<PropsCena> = ({ params, duracao, palavras = [], movimento }) => {
  const tela = useTela();
  const { u, deitado, area } = tela;
  const imagem = useImagem(txt(params, 'imagem'));
  const [chapeu, titulo, texto, carimbo, destaque, termo, significado] = ['chapeu', 'titulo', 'texto', 'carimbo', 'destaque', 'termo', 'significado'].map((k) => txt(params, k));
  const solto = destaqueSolto(params);
  const tempo = useTempoDaCena(duracao);
  const entradas = entradasDaImagemTexto(params, palavras, tempo);
  // O destaque fora do texto entra com o título e não segura os outros.
  const emSolto = entradaDoDestaqueSolto(params, palavras, tempo, entradas[2]);
  const emLinha = deitado && Boolean(imagem);
  const marca = txt(params, 'marca').toLowerCase() === 'x' ? { em: entradas[5], some: quadroMandado(txt(params, 'quando_marca_some'), palavras) } : null;
  const largura = emLinha ? Math.min(900 * u, area.width - 840 * u) : area.width * (deitado ? 0.72 : 0.96);
  const noCentro = useObraNoCentro(leituraDaImagemTexto(params, palavras, tempo), tempo, movimento);
  // Em 9:16 a imagem fica em cima e cede espaço primeiro; a letra só diminui com ela no mínimo.
  const empilhada = Boolean(imagem) && !deitado;
  const disponivel = area.height - (empilhada ? (OBRA_MINIMA + ENTRE_OBRA_E_COLUNA) * u : 0);
  const medidas = ajustarColuna({ chapeu, titulo, solto, texto, termo, significado, carimbo }, { largura, disponivel, temImagem: Boolean(imagem), deitado, u });
  const teto = empilhada ? Math.max(OBRA_MINIMA * u, area.height - medidas.total - ENTRE_OBRA_E_COLUNA * u) : Infinity;
  const direita = txt(params, 'lado') === 'direita';
  const vao = (emLinha ? 90 : 36) * u;
  // Do centro da tela até o lugar da obra: metade do vão e do que o texto ocupa.
  const deslocamento = emLinha
    ? `translateX(${(direita ? -1 : 1) * noCentro.falta * (vao + largura) / 2}px)`
    : `translateY(${noCentro.falta * (vao + medidas.total) / 2}px)`;
  return (
    <Cena style={{ flexDirection: emLinha ? (direita ? 'row-reverse' : 'row') : 'column', gap: vao }}>
      {imagem ? (
        <div style={{ flexShrink: 0, transform: deslocamento }}>
          <Obra params={params} movimento={noCentro.movimento} imagem={imagem} em={entradas[0]} marca={marca} teto={teto} />
        </div>
      ) : null}
      <Coluna {...{ chapeu, titulo, texto, carimbo, destaque, solto, termo, significado, entradas, emSolto, emLinha, largura, medidas }} />
    </Cena>
  );
};

export default comEntrada(EnsaioImagemTexto);
