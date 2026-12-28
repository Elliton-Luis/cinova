// Avisos sobre o ritmo do texto na tela: trecho parado, texto rápido demais e começo vazio.
import type { CenaTimeline, TimelineProjeto } from '../contratos.ts';
import { lerCena, lerComeco, selosNaImagem, type LeituraDaCena } from './comeco_vazio.ts';
import { ANIMACAO_DO_TEXTO_S, segundosDeLeitura } from './tempo_de_leitura.ts';

const PARADO_MAXIMO_S = 4;

const segundos = (quadros: number, fps: number): string => `${(quadros / fps).toFixed(1)} s`;

function avisarSeloPerdido(cena: CenaTimeline, atraso: number): string[] {
  return (cena.selos ?? [])
    .filter((s) => s.sai <= atraso)
    .map((s) => `Cena "${cena.id}": o selo "${s.imagem.split('/').pop()}" sai antes de a imagem da cena aparecer. Ele não aparece e não toca. Mude o "ate" para uma palavra dita depois.`);
}

const avisarTituloAdiantado = (cena: CenaTimeline, leitura: LeituraDaCena): string[] =>
  (leitura.titulosAdiantados ?? []).map((chave) => `Cena "${cena.id}": o título entra antes de "quando_${chave}", porque a leitura dele e do apoio não cabe no resto da cena. Encurte o apoio ou antecipe o título.`);

function avisarTrechoParado(cena: CenaTimeline, leitura: LeituraDaCena, fps: number, atraso: number): string[] {
  const selos = selosNaImagem(cena, atraso).map((s) => s.entra);
  const entradas = [0, ...leitura.textos.map((t) => t.em), ...(leitura.novidades ?? []), ...selos, cena.duracao].sort((a, b) => a - b);
  // Com obra, a tela já mostra algo: conta só a caixa que espera o texto.
  const trechos: [number, number][] = leitura.emObra === null
    ? entradas.slice(1).map((ate, i) => [entradas[i], ate])
    : leitura.caixa ? [leitura.caixa] : [];
  return trechos
    .filter(([de, ate]) => ate - de > PARADO_MAXIMO_S * fps)
    .map(([de, ate]) => `Cena "${cena.id}": ${segundos(ate - de, fps)} sem nada novo na tela, de ${segundos(de, fps)} a ${segundos(ate, fps)} da cena. Antecipe um texto com quando_* ou divida a cena.`);
}

function avisarTextoRapido(cena: CenaTimeline, leitura: LeituraDaCena, fps: number, atraso: number): string[] {
  return leitura.textos.flatMap(({ texto, em, ate = cena.duracao, segueAFala }) => {
    const naTela = ate - Math.max(em, atraso) - Math.round(ANIMACAO_DO_TEXTO_S * fps);
    const preciso = segundosDeLeitura(texto);
    if (segueAFala || naTela >= Math.floor(preciso * fps)) return [];
    return [`Cena "${cena.id}": o texto "${texto}" fica completo por ${segundos(Math.max(0, naTela), fps)}, e precisa de ${preciso.toFixed(1)} s. Encurte o texto ou dê mais fala à cena.`];
  });
}

export function listarAvisosDeRitmoDoTexto(timeline: TimelineProjeto): string[] {
  const { fps } = timeline.formato;
  return timeline.cenas.flatMap((cena, i) => {
    const leitura = lerCena(timeline, cena);
    if (!leitura) return [];
    const { vazio, atraso } = lerComeco(timeline, i);
    // Na citação dita o quando_texto não vale: a saída é outra.
    const correcao = leitura.textos.some((t) => t.segueAFala)
      ? 'A citação segue a fala: comece a fala da cena por ela ou tire citacao=true.'
      : 'Ponha o quando_* do primeiro texto numa palavra dita antes.';
    const comeco = vazio ? [`Cena "${cena.id}": começa com ${segundos(vazio, fps)} de tela vazia. ${correcao}`] : [];
    return [...comeco, ...avisarSeloPerdido(cena, atraso), ...avisarTituloAdiantado(cena, leitura), ...avisarTrechoParado(cena, leitura, fps, atraso), ...avisarTextoRapido(cena, leitura, fps, atraso)];
  });
}
