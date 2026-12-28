// Imagem com texto: tamanhos que mantêm a imagem e a coluna dentro da área útil.
import { medirCarimbo } from './medidas_do_carimbo.ts';
import { alturaDoTexto, LARGURA_DA_LETRA, tamanhoQueCabe } from './medidas.ts';

type Tela = { u: number; deitado: boolean; legendas: boolean; alturaDaTela: number; area: { width: number; height: number } };

// `teto`: altura que sobra para a obra quando os textos pedem mais.
export function medirMoldura(proporcaoDaImagem: number, { u, deitado, legendas, area }: Tela, teto = Infinity) {
  const larguraMaxima = deitado ? 720 * u : area.width * 0.86;
  // O que sobra da área é da moldura (32) e do crédito (40).
  const alturaMaxima = deitado ? area.height - 80 * u : (legendas ? 560 : 700) * u;
  // Proporção limitada: imagem muito fina ou muito larga é cortada nas pontas.
  const proporcao = Math.min(1.5, Math.max(0.68, proporcaoDaImagem));
  return { proporcao, altura: Math.min(teto, alturaMaxima, larguraMaxima / proporcao) };
}

type Textos = { chapeu: string; titulo: string; solto: string; texto: string; termo: string; significado: string; carimbo: string };
type Coluna = { largura: number; disponivel: number; temImagem: boolean; deitado: boolean; u: number };

const ESCALA_MINIMA = 0.4;
// O título continua maior que o texto, que para no mínimo legível.
const TITULO_ACIMA_DO_MINIMO = 1.25;
const PASSO_DA_ESCALA = 0.04;

function medirNaEscala(textos: Textos, coluna: Coluna, escala: number) {
  const { largura, temImagem, deitado, u } = coluna;
  const minimo = (deitado ? 30 : 36) * u;
  const folga = temImagem && !deitado ? 0.8 : 1;
  const medir = (texto: string, altura: number, maxima: number, entrelinha: number, larguraDaLetra: number, piso = minimo) => {
    const caixa = { largura, altura: altura * u * escala, maxima: Math.max(maxima * u * escala, piso), minimo: piso, entrelinha, larguraDaLetra };
    const tamanho = tamanhoQueCabe(texto, caixa);
    // 4 % de folga: o navegador equilibra as linhas e pode quebrar antes.
    return { tamanho, altura: alturaDoTexto(texto, tamanho, { ...caixa, largura: largura * 0.96 }) };
  };
  const titulo = medir(textos.titulo, 300 * folga, temImagem ? 84 : 104, 1.16, LARGURA_DA_LETRA.titulo, minimo * TITULO_ACIMA_DO_MINIMO);
  const solto = medir(textos.solto, 200 * folga, textos.titulo ? 56 : 130, 1.2, LARGURA_DA_LETRA.titulo);
  const texto = medir(textos.texto, temImagem ? 200 : 230, 36, 1.45, LARGURA_DA_LETRA.corpo);
  const maximoDoCarimbo = (temImagem && !deitado ? 72 : 88) * escala;
  const doCarimbo = Math.max(maximoDoCarimbo * u, minimo);
  const carimbo = textos.carimbo ? medirCarimbo(textos.carimbo, largura, doCarimbo).tamanho * 1.36 + largura * 0.04 + 8 * u : 0;
  // O bloco do significado: margem, a palavra e as linhas da explicação.
  const letraDoSignificado = Math.max(32 * u, minimo);
  const significado = textos.termo || textos.significado
    ? 36 * u + Math.max(40 * u, minimo) * 1.3 + alturaDoTexto(textos.significado, letraDoSignificado, { largura: largura * 0.92, entrelinha: 1.4, larguraDaLetra: LARGURA_DA_LETRA.corpo })
    : 0;
  const total =
    (textos.chapeu ? 60 * u : 0) + titulo.altura + solto.altura + (textos.titulo || textos.texto ? 52 * u : 0) +
    texto.altura + significado + carimbo;
  return { total, tamanhoTitulo: titulo.tamanho, tamanhoSolto: solto.tamanho, tamanhoTexto: texto.tamanho, maximoDoCarimbo: doCarimbo / u };
}

export function ajustarColuna(textos: Textos, coluna: Coluna) {
  let medidas = medirNaEscala(textos, coluna, 1);
  for (let escala = 1 - PASSO_DA_ESCALA; medidas.total > coluna.disponivel && escala >= ESCALA_MINIMA; escala -= PASSO_DA_ESCALA) {
    medidas = medirNaEscala(textos, coluna, escala);
  }
  return medidas;
}
