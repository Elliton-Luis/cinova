// Em que quadros o projetor e o chiado tocam. Fora de filme_antigo.ts: mudar o som não refaz a imagem.
import path from 'node:path';
import type { PerfilVideo, RoteiroParsed, SomDoFilmeTimeline, TimelineProjeto } from '../contratos.ts';
import { lerForcaDoFilme, listarQuadrosDeTroca } from './filme_antigo.ts';

export const SONS_DO_FILME = ['projetor_ligando', 'projetor_rodando', 'chiado_de_filme'];

const ENTRADA_S = 0.15;
const SAIDA_NAS_PONTAS_S = 1;
const SAIDA_NA_TROCA_S = 0.6;
const DURACAO_DA_PONTA_S = 3;
const DURACAO_DA_TROCA_S = 1.5;
// Um silêncio mais curto que isto soa como um buraco.
const MENOR_PAUSA_ENTRE_JANELAS_S = 0.6;
// O som é raro: a troca só soa longe do começo, do fim e da última troca com som.
const MENOR_DISTANCIA_DA_TROCA_COM_SOM_S = 60;
const TROCAS_COM_SOM_MAXIMAS = 2;

type Janela = { som: string; inicio: number; fim: number; saidaS: number };

export const usaSomDoFilme = (roteiro: RoteiroParsed, perfil: PerfilVideo): boolean =>
  roteiro.som_do_filme !== false && lerForcaDoFilme(roteiro, perfil) > 0;

function listarQuadrosDeTrocaComSom(timeline: TimelineProjeto): number[] {
  const { duracao, formato: { fps } } = timeline;
  const menorDistancia = MENOR_DISTANCIA_DA_TROCA_COM_SOM_S * fps;
  const comSom: number[] = [];
  for (const quadro of listarQuadrosDeTroca(timeline)) {
    if (comSom.length === TROCAS_COM_SOM_MAXIMAS) break;
    const anterior = comSom.at(-1) ?? 0;
    if (quadro - anterior >= menorDistancia && duracao - quadro >= menorDistancia) comSom.push(quadro);
  }
  return comSom;
}

function listarJanelas(timeline: TimelineProjeto): Janela[] {
  const { duracao, formato: { fps } } = timeline;
  // No vídeo curto, o começo e o fim ficam com metade do tempo cada um.
  const ponta = Math.min(Math.round(DURACAO_DA_PONTA_S * fps), Math.floor(duracao / 2));
  const nasPontas = (som: string, inicio: number): Janela =>
    ({ som, inicio, fim: inicio + ponta, saidaS: SAIDA_NAS_PONTAS_S });
  const nasTrocas = listarQuadrosDeTrocaComSom(timeline).map((quadro): Janela => ({
    som: 'projetor_rodando',
    inicio: quadro,
    fim: Math.min(duracao, quadro + Math.round(DURACAO_DA_TROCA_S * fps)),
    saidaS: SAIDA_NA_TROCA_S,
  }));
  return [
    nasPontas('projetor_ligando', 0),
    nasPontas('chiado_de_filme', 0),
    ...nasTrocas,
    nasPontas('projetor_rodando', duracao - ponta),
    nasPontas('chiado_de_filme', duracao - ponta),
  ].filter((j) => j.fim > j.inicio);
}

// Janelas do mesmo som que se cruzam ou quase se encostam viram uma só, com a saída da que acaba por último.
function juntarJanelasProximas(janelas: Janela[], fps: number): Janela[] {
  const menorPausa = MENOR_PAUSA_ENTRE_JANELAS_S * fps;
  const juntas: Janela[] = [];
  for (const janela of [...janelas].sort((a, b) => a.inicio - b.inicio)) {
    const anterior = [...juntas].reverse().find((j) => j.som === janela.som);
    if (!anterior || janela.inicio - anterior.fim >= menorPausa) juntas.push({ ...janela });
    else if (janela.fim > anterior.fim) Object.assign(anterior, { fim: janela.fim, saidaS: janela.saidaS });
  }
  return juntas;
}

export function acrescentarSomDoFilme(
  timeline: TimelineProjeto,
  roteiro: RoteiroParsed,
  resolverSom: (nome: string) => string,
): TimelineProjeto {
  const forca = timeline.filme_antigo;
  if (!forca || roteiro.som_do_filme === false) return timeline;
  const { fps } = timeline.formato;
  const sons = juntarJanelasProximas(listarJanelas(timeline), fps).map(({ som, inicio, fim, saidaS }): SomDoFilmeTimeline => {
    const duracao = fim - inicio;
    return {
      arquivo: resolverSom(som),
      inicio,
      duracao,
      entrada: Math.min(duracao, Math.ceil(ENTRADA_S * fps)),
      saida: Math.min(duracao, Math.ceil(saidaS * fps)),
      volume: forca,
    };
  });
  return sons.length ? { ...timeline, sons_do_filme: sons } : timeline;
}

export function listarLinhasDoSomDoFilme(timeline: TimelineProjeto): string[] {
  const { fps } = timeline.formato;
  const segundos = (quadros: number) => (quadros / fps).toFixed(1);
  return (timeline.sons_do_filme ?? []).map(
    (s) => `Som do filme: ${path.basename(s.arquivo, '.wav')} de ${segundos(s.inicio)} s a ${segundos(s.inicio + s.duracao)} s.`,
  );
}
