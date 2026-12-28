// O quadro em que aparece cada elemento que pode ter som, pelo nome do parâmetro.
import type { PalavraDaCena, TempoDaCena } from '../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../_base/leitura_de_params.ts';
import {
  entradasDaDefinicao,
  entradasDaImagem,
  entradasDaImagemTexto,
  temposDaComparacao,
  temposDaFrase,
  temposDoDueto,
} from './cenas/tempos_das_cenas.ts';

type Params = Record<string, unknown>;
export type InstantesDosElementos = (params: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) => Record<string, number>;

// Parâmetro vazio não entra. A entrada da cena começa no primeiro quadro.
function listarPresentes(p: Params, quadros: Record<string, number | undefined>): Record<string, number> {
  return Object.fromEntries(
    Object.entries({ entrada: 0, ...quadros }).filter(
      (par): par is [string, number] => par[1] !== undefined && txt(p, par[0]).trim() !== '',
    ),
  );
}

export const instantesDaEntrada: InstantesDosElementos = (p) => listarPresentes(p, {});

export const instantesDaFrase: InstantesDosElementos = (p, palavras, tempo) => {
  const t = temposDaFrase(p, palavras, tempo);
  return listarPresentes(p, { risco: t.risco?.em, termo: t.emTermo, resposta: t.emResposta });
};

export const instantesDaComparacao: InstantesDosElementos = (p, palavras, tempo) =>
  listarPresentes(p, { carimbo: temposDaComparacao(p, palavras, tempo).entradas[4] });

export const instantesDoDueto: InstantesDosElementos = (p, palavras, tempo) =>
  listarPresentes(p, { dir_imagem: temposDoDueto(p, palavras, tempo).emDireita });

export const instantesDaImagem: InstantesDosElementos = (p, palavras, tempo) => {
  const entradas = entradasDaImagem(p, palavras, tempo);
  // Na tela cheia a imagem não tem moldura.
  const emoldurada = txt(p, 'modo') === 'cheia' ? undefined : entradas[0];
  return listarPresentes(p, { imagem: emoldurada, termo: entradas[5], carimbo: entradas[6] });
};

export const instantesDaImagemTexto: InstantesDosElementos = (p, palavras, tempo) => {
  const entradas = entradasDaImagemTexto(p, palavras, tempo);
  return listarPresentes(p, { imagem: entradas[0], termo: entradas[4], carimbo: entradas[6] });
};

export const instantesDaDefinicao: InstantesDosElementos = (p, palavras, tempo) => {
  const entradas = entradasDaDefinicao(p, palavras, tempo);
  return listarPresentes(p, { imagem: entradas[0], termo: entradas[2] });
};
