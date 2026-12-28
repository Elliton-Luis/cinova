// O começo vazio de cada cena e o que o sistema faz com ele. Desenho, som, folha e plano leem daqui.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaTimeline, SeloTimeline, TimelineProjeto } from '../contratos.ts';
import {
  ANIMACAO_DO_TEXTO_S,
  CITACAO_COBRE_O_TEXTO_ATE_S,
  CITACAO_COMPLETA_MINIMA_S,
  limiteDoVazio,
  SEGURAR_A_CENA_ATE_S,
  VAZIO_TOLERADO_S,
} from './tempo_de_leitura.ts';
import { listarPalavrasDaCena, type TempoDaCena } from './tempo_dos_elementos.ts';

export type TextoNaTela = {
  texto: string;
  em: number; // quadro em que o texto acaba de entrar
  ate?: number; // some antes do corte
  segueAFala?: boolean; // citação dita na fala: não se adianta
};

export type LeituraDaCena = {
  textos: TextoNaTela[];
  novidades?: number[]; // o que mais aparece: cada palavra de uma frase, o risco, a marca
  emObra: number | null;
  ladoReservado: boolean; // a obra deixa um lado para o texto
  caixa?: [number, number]; // quadro desenhado à espera do texto
  titulosAdiantados?: string[]; // o título que entra antes do `quando_` dele, com o apoio
};

export const tempoDaCena = ({ cenas, formato }: TimelineProjeto, indice: number): TempoDaCena => ({
  duracao: cenas[indice].duracao,
  fps: formato.fps,
  semSegurar: indice === 0,
});

export function lerCena(timeline: TimelineProjeto, cena: CenaTimeline): LeituraDaCena | undefined {
  const indice = timeline.cenas.findIndex((c) => c.id === cena.id);
  return METADADOS_CENAS[cena.tipo]?.leitura?.(cena.params, listarPalavrasDaCena(timeline.falas, cena), tempoDaCena(timeline, indice));
}

/** Com a cena anterior na tela, o selo entra junto com a imagem. O que já saiu não aparece. */
export const selosNaImagem = ({ selos = [] }: CenaTimeline, atraso: number): SeloTimeline[] =>
  selos.filter((s) => s.sai > atraso).map((s) => (s.entra < atraso ? { ...s, entra: atraso } : s));

export function medirVazio(leitura: LeituraDaCena): number {
  // A frase aparece na primeira palavra, não quando fica completa.
  const texto = Math.min(...leitura.textos.map((t) => t.em), ...(leitura.novidades ?? []));
  const vazio = leitura.ladoReservado ? texto : Math.min(texto, leitura.emObra ?? Infinity);
  return Number.isFinite(vazio) ? vazio : 0;
}

/** A obra entra no centro e vai para o lado quando o texto chega. */
export const obraVaiAoCentro = (leitura: LeituraDaCena, tempo: TempoDaCena): boolean =>
  leitura.ladoReservado && leitura.emObra !== null && medirVazio(leitura) > limiteDoVazio(tempo);

// Citação que mal fica completa: a cena dela continua na tela, por cima do começo da seguinte.
function segurarCitacao(timeline: TimelineProjeto, indice: number): number {
  const anterior = timeline.cenas[indice - 1];
  const citacao = anterior && lerCena(timeline, anterior)?.textos.find((t) => t.segueAFala);
  if (!citacao) return 0;
  const { fps } = timeline.formato;
  const completa = anterior.duracao - citacao.em - Math.round(ANIMACAO_DO_TEXTO_S * fps);
  const falta = Math.round(CITACAO_COMPLETA_MINIMA_S * fps) - completa;
  const seguinte = lerCena(timeline, timeline.cenas[indice]);
  const texto = Math.min(...(seguinte?.textos.map((t) => t.em) ?? []), ...(seguinte?.novidades ?? []));
  const cobreDemais = falta - texto > CITACAO_COBRE_O_TEXTO_ATE_S * fps || falta >= timeline.cenas[indice].duracao;
  return falta > 0 && !cobreDemais ? falta : 0;
}

/** `atraso`: quadros em que a cena anterior fica na tela. `vazio`: o que sobra sem solução. */
export function lerComeco(timeline: TimelineProjeto, indice: number): { atraso: number; vazio: number } {
  const cena = timeline.cenas[indice];
  const daCitacao = segurarCitacao(timeline, indice);
  const leitura = lerCena(timeline, cena);
  if (!leitura) return { atraso: daCitacao, vazio: 0 };
  const tempo = tempoDaCena(timeline, indice);
  const vazio = medirVazio(leitura);
  if (vazio <= VAZIO_TOLERADO_S * tempo.fps || obraVaiAoCentro(leitura, tempo)) return { atraso: daCitacao, vazio: 0 };
  const segura = !tempo.semSegurar && vazio <= SEGURAR_A_CENA_ATE_S * tempo.fps;
  return segura ? { atraso: Math.max(vazio, daCitacao), vazio: 0 } : { atraso: daCitacao, vazio };
}

export const listarAtrasos = (timeline: TimelineProjeto): number[] =>
  timeline.cenas.map((_, i) => lerComeco(timeline, i).atraso);
