import { emQuadros, QUADROS_POR_SEGUNDO, type Intervalo, type Trecho } from './tipos.ts';

const MARGEM_S = 0.2;
const SILENCIO_LONGO_S = 0.5;
const SILENCIO_QUE_FICA_S = 0.2;
const SILENCIO_ANTES_DA_REACAO_S = 0.8;
const RESPIRO_DEPOIS_DO_SOM_S = 0.1;

type Pedido = {
  palavras: Intervalo[];
  risos: Intervalo[];
  picos: Intervalo[];
  de_s?: number;
  ate_s?: number;
};

// `reacao` é riso ou pico: a pausa antes dele fica mais longa.
type Som = Intervalo & { reacao: boolean };

// Sem `de_s` ou `ate_s`, vale da primeira à última palavra ou riso, com margem.
export function definirLimites({ palavras, risos, de_s, ate_s }: Omit<Pedido, 'picos'>): Intervalo | undefined {
  const sons = [...palavras, ...risos];
  if (!sons.length && (de_s === undefined || ate_s === undefined)) return undefined;
  const de = de_s ?? Math.max(0, Math.min(...sons.map((s) => s.de)) - MARGEM_S);
  const ate = ate_s ?? Math.max(...sons.map((s) => s.ate)) + MARGEM_S;
  return ate > de ? { de, ate } : undefined;
}

export function listarPalavrasDoTrecho<T extends Intervalo>(palavras: T[], limites: Intervalo): T[] {
  return palavras.filter(({ de, ate }) => {
    const meio = (de + ate) / 2;
    return meio >= limites.de && meio <= limites.ate;
  });
}

function listarSons({ palavras, risos, picos }: Pedido, limites: Intervalo): Som[] {
  const reacoes = [...risos, ...picos].filter((s) => s.ate > limites.de && s.de < limites.ate);
  return [
    ...listarPalavrasDoTrecho(palavras, limites).map(({ de, ate }) => ({ de, ate, reacao: false })),
    ...reacoes.map(({ de, ate }) => ({ de, ate, reacao: true })),
  ]
    .map((s) => ({ ...s, de: Math.max(s.de, limites.de), ate: Math.min(s.ate, limites.ate) }))
    .sort((a, b) => a.de - b.de || Number(b.reacao) - Number(a.reacao));
}

// Do silêncio longo ficam um respiro depois do som anterior e o resto antes do seguinte.
function encurtarSilencios(sons: Som[], limites: Intervalo): Intervalo[] {
  const ficam: Intervalo[] = [];
  let comeco = limites.de;
  let fim = limites.de;
  for (const som of sons) {
    const silencio = som.de - fim;
    if (silencio > SILENCIO_LONGO_S) {
      const sobra = som.reacao ? Math.min(silencio, SILENCIO_ANTES_DA_REACAO_S) : SILENCIO_QUE_FICA_S;
      const depois = fim === limites.de ? 0 : RESPIRO_DEPOIS_DO_SOM_S;
      ficam.push({ de: comeco, ate: fim + depois });
      comeco = som.de - (sobra - depois);
    }
    fim = Math.max(fim, som.ate);
  }
  const silencioFinal = limites.ate - fim > SILENCIO_LONGO_S;
  ficam.push({ de: comeco, ate: silencioFinal ? fim + SILENCIO_QUE_FICA_S : limites.ate });
  return ficam;
}

function converterEmQuadros(intervalos: Intervalo[]): Trecho[] {
  const trechos: Trecho[] = [];
  for (const intervalo of intervalos) {
    const trecho = { de: emQuadros(intervalo.de), ate: emQuadros(intervalo.ate) };
    if (trecho.ate <= trecho.de) continue;
    const anterior = trechos.at(-1);
    if (anterior && trecho.de <= anterior.ate) anterior.ate = Math.max(anterior.ate, trecho.ate);
    else trechos.push(trecho);
  }
  return trechos;
}

export function listarTrechosQueFicam(pedido: Pedido): Trecho[] {
  const limites = definirLimites(pedido);
  if (!limites) return [];
  const sons = listarSons(pedido, limites);
  return sons.length ? converterEmQuadros(encurtarSilencios(sons, limites)) : [];
}

export const contarQuadros = (trechos: Trecho[]): number => trechos.reduce((soma, t) => soma + t.ate - t.de, 0);

// Leva um instante do original ao instante do vídeo cortado.
export function localizarNoCorte(trechos: Trecho[], instante_s: number): number {
  const quadro = instante_s * QUADROS_POR_SEGUNDO;
  let anteriores = 0;
  for (const { de, ate } of trechos) {
    if (quadro <= ate) return (anteriores + Math.max(0, quadro - de)) / QUADROS_POR_SEGUNDO;
    anteriores += ate - de;
  }
  return anteriores / QUADROS_POR_SEGUNDO;
}
