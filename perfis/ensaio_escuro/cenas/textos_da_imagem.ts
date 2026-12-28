// Um título e um apoio: `faixa` é o título quando não há `titulo`, e o apoio quando não há `texto`.
import { txt } from '../../_base/params.ts';

export type Linha = { conteudo: string; em: number };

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
