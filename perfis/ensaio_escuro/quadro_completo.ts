// Primeiro quadro de cada cena com todos os elementos já dentro: é o que a folha rápida fotografa.
import { type PalavraDaCena, type TempoDaCena } from '../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../_base/leitura_de_params.ts';
import { lerRamos } from './cenas/parametros.ts';
import {
  ATRASO_DO_ITEM_DO_MAPA,
  entradaDoDestaqueSolto,
  entradasDaDefinicao,
  entradasDaImagem,
  entradasDaImagemTexto,
  entradasDaLinhaDoTempo,
  entradasDoEncerramento,
  entradasDoMapa,
  temposDaComparacao,
  temposDaFrase,
  temposDoDueto,
} from './cenas/tempos_das_cenas.ts';

export type QuadroCompleto = (params: Record<string, unknown>, palavras: PalavraDaCena[], tempo: TempoDaCena) => number;

// Cobre a animação mais longa de um elemento e a entrada em círculo.
const ASSENTAMENTO_S = 1.1;
const CRESCIMENTO_DO_DUETO_S = 1.5;

const assentar = (quadros: (number | undefined)[], { fps }: TempoDaCena): number =>
  Math.max(0, ...quadros.filter((q) => q !== undefined)) + Math.round(ASSENTAMENTO_S * fps);

export const quadroDaFrase: QuadroCompleto = (p, palavras, tempo) => {
  const t = temposDaFrase(p, palavras, tempo);
  return assentar([t.emChapeu, t.emTermo, t.frase.at(-1)?.inicio, txt(p, 'resposta') ? t.emResposta : undefined, t.risco?.em], tempo);
};

export const quadroDaComparacao: QuadroCompleto = (p, palavras, tempo) => {
  const t = temposDaComparacao(p, palavras, tempo);
  return assentar([...t.entradas, txt(p, 'foco') ? t.emFoco : undefined], tempo);
};

export const quadroDoDueto: QuadroCompleto = (p, palavras, tempo) => {
  const t = temposDoDueto(p, palavras, tempo);
  if (t.cresce === null) return assentar([t.emEsquerda, t.emEsqTexto, t.emDireita, t.emDirTexto], tempo);
  const textosFinais = assentar([txt(p, 'final_titulo') ? t.emTitulo : undefined, txt(p, 'final_texto') ? t.emTexto : undefined], tempo);
  return Math.max(textosFinais, t.cresce + Math.round(CRESCIMENTO_DO_DUETO_S * tempo.fps));
};

export const quadroDaImagem: QuadroCompleto = (p, palavras, tempo) => assentar(entradasDaImagem(p, palavras, tempo), tempo);

export const quadroDaImagemTexto: QuadroCompleto = (p, palavras, tempo) => {
  const entradas = entradasDaImagemTexto(p, palavras, tempo);
  return assentar([...entradas, entradaDoDestaqueSolto(p, palavras, tempo, entradas[2])], tempo);
};

export const quadroDaDefinicao: QuadroCompleto = (p, palavras, tempo) => assentar(entradasDaDefinicao(p, palavras, tempo), tempo);

export const quadroDoMapa: QuadroCompleto = (p, palavras, tempo) => {
  const ramos = lerRamos(txt(p, 'ramos'));
  const [emCentro, ...emRamos] = entradasDoMapa(p, palavras, tempo);
  return assentar([emCentro, ...emRamos.map((em, i) => em + ATRASO_DO_ITEM_DO_MAPA * ramos[i].itens.length)], tempo);
};

export const quadroDaLinhaDoTempo: QuadroCompleto = (p, palavras, tempo) => assentar(entradasDaLinhaDoTempo(p, palavras, tempo), tempo);

export const quadroDoEncerramento: QuadroCompleto = (p, palavras, tempo) => assentar(entradasDoEncerramento(p, palavras, tempo), tempo);
