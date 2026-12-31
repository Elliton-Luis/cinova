// Quando cada coisa acontece, em segundos. As cenas animam e o foley toca pelos mesmos números.
import { txt } from '../../../_base/leitura_de_params.ts';
import { estaAceso, lerDesenho, lerDesenhos, lerNumeroDaEtapa, type NomeDoDesenho, type Params } from './parametros.ts';

export const DURACAO_DA_ACAO_S = 2.8;

// Os instantes com som dentro da ação de cada desenho.
const BATIDAS: Record<NomeDoDesenho, number[]> = {
  celular: [0.85, 1.15], documento: [0.3, 0.8, 1.95], caixa: [1.15, 2.05], caminhao: [0.3, 1.9],
  pessoa: [0.6, 1.5], loja: [0.5, 1.4], predio: [0.4, 1.4], dinheiro: [0.6, 1.3], calendario: [0.5, 1.6], consulta: [0.5, 1.4],
  mensagem: [0.4, 1.3],
  escudo: [0.5, 1.4],
  grafico: [0.4, 1.5],
  ferramenta: [0.5, 1.5],
};

export function temposDaEtapa(fim: number) {
  const viagem = Math.min(1.7, fim * 0.4);
  const acende = viagem * 0.72;
  const comeca = viagem * 0.92;
  // Cena curta: a ação anda mais depressa e termina antes do corte.
  const ritmo = Math.max(1, DURACAO_DA_ACAO_S / Math.max(0.3, fim - comeca));
  // O texto entra com a câmera além da metade do caminho: a estação nova já domina o quadro.
  return { viagem, acende, comeca, ritmo, texto: viagem * 0.55 };
}

export function temposDoMapa(fim: number) {
  const recuar = Math.min(2, fim * 0.45);
  return {
    riscar: Math.min(1.5, fim * 0.35), // o caminho se desenha
    descer: Math.max(0, fim - Math.min(1.7, fim * 0.4)), // começa a ir à primeira estação
    recuar,
    texto: recuar * 0.5, // no aceso, o título entra com o recuo da câmera
    chegada: [recuar + 0.2, Math.max(recuar + 0.4, Math.min(3.6, fim * 0.8))] as const,
  };
}

export type Instantes = (p: Params, duracao: number, fps: number) => Record<string, number[]>;
const quadros = (fps: number, ...segundos: number[]) => segundos.map((v) => Math.round(v * fps));

export const sonsDaPergunta: Instantes = (p, _duracao, fps) => ({
  entrada: [0],
  acao: quadros(fps, ...BATIDAS[lerDesenho(txt(p, 'desenho', 'caixa'))].map((s) => 0.5 + s)),
});

export const sonsDaEtapa: Instantes = (p, duracao, fps) => {
  const desenhos = lerDesenhos(p);
  const nome = desenhos[lerNumeroDaEtapa(p, desenhos.length) - 1];
  const { acende, comeca, ritmo } = temposDaEtapa((duracao - 1) / fps);
  return { viagem: quadros(fps, 0.05), acende: quadros(fps, acende), acao: quadros(fps, ...BATIDAS[nome].map((s) => comeca + s / ritmo)) };
};

export const sonsDoMapa: Instantes = (p, duracao, fps): Record<string, number[]> => {
  const { riscar, descer, chegada } = temposDoMapa((duracao - 1) / fps);
  if (estaAceso(p)) return { viagem: quadros(fps, 0.05), chegada: quadros(fps, chegada[1]) };
  const total = lerDesenhos(p).length;
  return {
    pontos: quadros(fps, ...Array.from({ length: total }, (_, i) => (riscar * (i + 0.6)) / (total + 1))),
    viagem: quadros(fps, descer),
  };
};

export const sonsDoDado: Instantes = (_p, duracao, fps) => ({ entrada: [0], numero: quadros(fps, Math.min(0.9, (duracao / fps) * 0.3)) });

// Tudo para 0,9 s depois do toque, para sobrarem 3 s parados na cena de 5 s.
export const temposDaAcao = (segundos: number): number => Math.min(1, Math.max(0.6, segundos - 4));

export const sonsDaAcao: Instantes = (_p, duracao, fps) => ({ entrada: [0], toque: quadros(fps, temposDaAcao(duracao / fps)) });
