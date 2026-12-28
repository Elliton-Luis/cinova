// As cenas do ensaio com os textos no limite de caracteres, para as medidas da tela.
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';

const PALAVRAS = 'Pensar pede tempo calma e atenção porque toda certeza apressada envelhece mal na memória'.split(' ');

/** Palavras até o limite exato de caracteres. */
export function ate(limite: number, inicio = 0): string {
  let texto = '';
  for (let i = inicio; texto.length < limite; i++) texto += `${texto ? ' ' : ''}${PALAVRAS[i % PALAVRAS.length]}`;
  return texto.slice(0, limite).replace(/ $/, 's');
}

export const CHAPEU = 'Rótulo alfa';
export const CREDITO = 'Rembrandt, obra zulu';
const comum = { chapeu: CHAPEU };
const palavra = { termo: ate(24, 5), significado: ate(60, 2) };
const obra = { imagem: 'claro.png', credito: CREDITO };

export const CENAS: Record<string, Record<string, string>> = {
  ensaio_frase: { ...comum, ...palavra, texto: ate(110), resposta: ate(20, 7) },
  ensaio_imagem_texto: { ...comum, ...palavra, ...obra, titulo: ate(40), texto: ate(60, 3) },
  ensaio_imagem: { ...comum, ...palavra, ...obra, titulo: ate(40), texto: ate(60, 3) },
  ensaio_definicao: {
    ...comum, ...obra, termo: ate(24, 5), origem: ate(20, 9), significado: ate(90, 2), texto: ate(110, 4),
  },
  ensaio_dueto: {
    ...comum, esq_imagem: 'claro.png', dir_imagem: 'claro.png', esq_texto: ate(40), dir_texto: ate(40, 3),
    final_titulo: ate(30, 5), final_texto: ate(40, 7), credito: CREDITO,
  },
  ensaio_encerramento: { titulo: ate(30, 5) },
  ensaio_comparacao: METADADOS_CENAS.ensaio_comparacao.exemplo.params as Record<string, string>,
  ensaio_mapa: METADADOS_CENAS.ensaio_mapa.exemplo.params as Record<string, string>,
  ensaio_linha_tempo: METADADOS_CENAS.ensaio_linha_tempo.exemplo.params as Record<string, string>,
};

export const linhaDaCena = (tipo: string, params: Record<string, string>, segundos = 6, id = 'c1'): string =>
  `== ${id} ${tipo} | ${segundos}s | ${Object.entries(params).map(([n, v]) => `${n}="${v}"`).join(' ')}`;
