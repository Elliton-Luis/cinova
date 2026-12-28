import { useVideoConfig } from 'remotion';
import { quadroMandado, type PalavraDaCena } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { txt, useTemaPerfil, type PropsCena } from '../../_base/params.ts';
import { Carimbo } from './carimbo.tsx';
import { Cena, useAindaSozinho, useEntrada, useEntradas, useTela } from './comum.tsx';
import { comEntrada } from './entrada.tsx';
import { TextoQueSobe } from './mascara.tsx';
import { alturaDoTexto, LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';

type Lado = {
  titulo: string;
  texto: string;
  emTitulo: number;
  emTexto: number;
  apaga: number;
  acende: number;
  carimbo: string;
  emCarimbo: number;
  reservaCarimbo: boolean;
  letras: Letras;
};

// Os dois lados usam a mesma letra e a mesma altura: os títulos ficam na mesma linha de base.
type Letras = { titulo: number; texto: number; alturaDoTitulo: number; alturaDoTexto: number };

function useLetras(titulos: string[], textos: string[], interna: number): Letras {
  const { u, deitado, minimo } = useTela();
  const maxima = (deitado ? 100 : 92) * u;
  // Uma palavra longa diminui a letra até este piso antes de o título quebrar.
  const piso = Math.max(minimo, 56 * u);
  const caixa = { largura: interna, larguraDaLetra: LARGURA_DA_LETRA.titulo, entrelinha: 1.1 };
  const titulo = Math.min(...titulos.map((t) => {
    const emUmaLinha = tamanhoQueCabe(t, { ...caixa, altura: maxima * 1.15, maxima, minimo: piso });
    return alturaDoTexto(t, emUmaLinha, caixa) <= emUmaLinha * 1.15 ? emUmaLinha : tamanhoQueCabe(t, { ...caixa, altura: (deitado ? 230 : 130) * u, maxima, minimo });
  }));
  const corpo = { largura: interna, larguraDaLetra: LARGURA_DA_LETRA.corpo, entrelinha: 1.35 };
  const texto = Math.min(...textos.map((t) => tamanhoQueCabe(t, { ...corpo, altura: (deitado ? 200 : 140) * u, maxima: 40 * u, minimo })));
  return {
    titulo,
    texto,
    alturaDoTitulo: Math.max(...titulos.map((t) => alturaDoTexto(t, titulo, { ...caixa, largura: interna * 0.96 }))),
    alturaDoTexto: Math.max(...textos.map((t) => alturaDoTexto(t, texto, { ...corpo, largura: interna * 0.96 }))),
  };
}

const larguraDoQuadro = (deitado: boolean, areaLargura: number, u: number): number =>
  deitado ? Math.min(760 * u, (areaLargura - 80 * u) / 2) : areaLargura;

const Quadro: React.FC<Lado> = (lado) => {
  const entrada = useEntrada();
  const tema = useTemaPerfil();
  const { u, deitado, area } = useTela();
  const largura = larguraDoQuadro(deitado, area.width, u);
  const interna = largura - 100 * u;
  const e = entrada(Math.min(lado.emTitulo, lado.emTexto) - 3, 14);
  const { letras } = lado;
  return (
    <div style={{ width: largura, minHeight: (deitado ? 480 : 420) * u, boxSizing: 'border-box', borderRadius: 4 * u, border: `${(2 + lado.acende * 2) * u}px solid ${tema.destaque}`, background: 'rgba(22,20,18,.85)', boxShadow: `0 0 ${lado.acende * 70 * u}px rgba(212,168,87,${lado.acende * 0.28})`, opacity: e * (1 - lado.apaga * 0.3), transform: `translateY(${(1 - e) * 36 * u}px)`, padding: `${(deitado ? 56 : 36) * u}px ${48 * u}px`, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center' }}>
      <div style={{ height: letras.alturaDoTitulo, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', fontFamily: tema.fonte_titulo, fontWeight: 400, fontSize: letras.titulo, lineHeight: 1.1, color: tema.destaque }}><div><TextoQueSobe texto={lado.titulo} em={lado.emTitulo} /></div></div>
      <div style={{ height: letras.alturaDoTexto, fontFamily: tema.fonte_corpo, fontSize: letras.texto, lineHeight: 1.35, color: tema.texto_suave, marginTop: (deitado ? 36 : 20) * u }}><TextoQueSobe texto={lado.texto} em={lado.emTexto} /></div>
      {lado.reservaCarimbo ? (
        <div style={{ height: (deitado ? 180 : 150) * u, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Carimbo texto={lado.carimbo} em={lado.emCarimbo} largura={interna} maximo={deitado ? 90 : 76} />
        </div>
      ) : null}
    </div>
  );
};

// Entradas na ordem da leitura e o momento em que o foco escurece o outro lado.
function useTemposDaComparacao(params: PropsCena['params'], palavras: PalavraDaCena[], duracao: number) {
  const { fps } = useVideoConfig();
  const chaves = ['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo'];
  const entradas = useEntradas(
    // O primeiro título entra com a cena, para a tela não começar vazia.
    chaves.map((k, i) => ({ texto: txt(params, k), quando: txt(params, `quando_${k}`), noComeco: i === 0 })),
    palavras,
    duracao,
  );
  // Sem `quando_foco`, ou com palavra que não é dita, o foco vem depois dos textos.
  const emFoco = quadroMandado(txt(params, 'quando_foco'), palavras) ?? Math.max(...entradas.slice(0, 4)) + Math.round(fps * 0.8);
  return { entradas, emFoco: Math.min(duracao - Math.ceil(fps * 0.7), emFoco) };
}

const EnsaioComparacao: React.FC<PropsCena> = ({ params, duracao, palavras = [] }) => {
  const entrada = useEntrada();
  const { u, deitado, area } = useTela();
  const { entradas, emFoco } = useTemposDaComparacao(params, palavras, duracao);
  const carimbo = txt(params, 'carimbo');
  const foco = txt(params, 'foco');
  const luz = entrada(emFoco, 12);
  const ladoDoCarimbo = txt(params, 'carimbo_lado') === 'direita' ? 'direita' : 'esquerda';
  const lados = [
    { nome: 'esquerda', prefixo: 'esq', indice: 0 },
    { nome: 'direita', prefixo: 'dir', indice: 2 },
  ].filter((l) => txt(params, `${l.prefixo}_titulo`) || txt(params, `${l.prefixo}_texto`));
  const temFoco = foco === 'esquerda' || foco === 'direita';
  const letras = useLetras(lados.map((l) => txt(params, `${l.prefixo}_titulo`)), lados.map((l) => txt(params, `${l.prefixo}_texto`)), larguraDoQuadro(deitado, area.width, u) - 100 * u);
  // Antes de o segundo quadro chegar, o primeiro fica no centro: meia tela nunca fica vazia.
  const falta = useAindaSozinho(Math.min(entradas[2], entradas[3]) - 3);
  const atePonta = lados.length < 2 ? 0 : (deitado ? (larguraDoQuadro(true, area.width, u) + 80 * u) / 2 : 230 * u) * falta;
  return (
    <Cena>
      {/* Os dois quadros têm a mesma altura em 16:9. */}
      <div style={{ display: 'flex', flexDirection: deitado ? 'row' : 'column', alignItems: deitado ? 'stretch' : 'center', gap: (deitado ? 80 : 40) * u, transform: deitado ? `translateX(${atePonta}px)` : `translateY(${atePonta}px)` }}>
      {lados.map((l) => (
        <Quadro
          key={l.nome}
          titulo={txt(params, `${l.prefixo}_titulo`)}
          texto={txt(params, `${l.prefixo}_texto`)}
          emTitulo={entradas[l.indice]}
          emTexto={entradas[l.indice + 1]}
          apaga={temFoco && foco !== l.nome ? luz : 0}
          acende={foco === l.nome ? luz : 0}
          carimbo={l.nome === ladoDoCarimbo ? carimbo : ''}
          emCarimbo={entradas[4]}
          letras={letras}
          reservaCarimbo={Boolean(carimbo) && (deitado || l.nome === ladoDoCarimbo)}
        />
      ))}
      </div>
    </Cena>
  );
};

export default comEntrada(EnsaioComparacao);
