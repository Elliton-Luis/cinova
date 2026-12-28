// Um título e um apoio: `faixa` é o título quando não há `titulo`, e o apoio quando não há `texto`.
import { txt } from '../../_base/leitura_de_params.ts';

export type Linha = { conteudo: string; em: number };

// Obra inteira com duas camadas de texto ou mais: um lado da tela é do texto.
export function temTextoAoLadoDaObra(params: Record<string, unknown>): boolean {
  const [titulo, texto, faixa, termo, significado, chapeu] = ['titulo', 'texto', 'faixa', 'termo', 'significado', 'chapeu'].map((k) => txt(params, k));
  const camadas = [titulo || faixa, texto || (titulo && faixa), termo || significado, chapeu].filter(Boolean).length;
  return Boolean(txt(params, 'imagem').trim()) && txt(params, 'modo') !== 'cheia' && camadas > 1;
}

export function lerTextosDaImagem(params: Record<string, unknown>, entradas: number[]) {
  const [, emChapeu, emTitulo, emTexto, emFaixa, emTermo, emCarimbo] = entradas;
  const [titulo, texto, faixa] = ['titulo', 'texto', 'faixa'].map((k) => txt(params, k));
  const linhaDoTitulo: Linha = titulo ? { conteudo: titulo, em: emTitulo } : { conteudo: faixa, em: emFaixa };
  const linhaDoApoio: Linha = texto ? { conteudo: texto, em: emTexto } : { conteudo: titulo ? faixa : '', em: emFaixa };
  return {
    titulo: linhaDoTitulo,
    apoio: linhaDoApoio,
    chapeu: { conteudo: txt(params, 'chapeu'), em: emChapeu },
    termo: txt(params, 'termo'),
    significado: txt(params, 'significado'),
    emTermo,
    carimbo: { conteudo: txt(params, 'carimbo'), em: emCarimbo },
  };
}
