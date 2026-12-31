// Decide o que entra no vídeo: os limites, os trechos, o som e a legenda.
import { agruparPalavras } from './grupos_de_palavras.ts';
import { cortarSom } from './cortar_som.ts';
import type { Gravacao } from './ler_gravacao.ts';
import { encontrarPicos } from './picos_de_volume.ts';
import { extrairSomBruto } from './som_do_corte.ts';
import { lerTrechosDoArquivo, medirVolumesDoArquivo } from './som_em_disco.ts';
import { emQuadros, FalhaDeCorte, QUADROS_POR_SEGUNDO, type Intervalo, type PalavraDoCorte, type Trecho } from './tipos.ts';
import {
  contarQuadros,
  definirLimites,
  listarPalavrasDoTrecho,
  listarTrechosQueFicam,
  localizarNoCorte,
} from './trechos_que_ficam.ts';

const DURACAO_MAXIMA_S = 180;
const FOLGA_DO_FIM_S = 0.05;

export type Plano = {
  trechos: Trecho[];
  limites: Trecho;
  grupos: PalavraDoCorte[][];
  som: Float32Array;
  duracao_s: number;
  cortado_s: number;
  pessoas: number;
};

type Pedido = { de_s?: number; ate_s?: number };

function recusarLongo(trechos: Trecho[]): void {
  if (contarQuadros(trechos) > DURACAO_MAXIMA_S * QUADROS_POR_SEGUNDO) {
    throw new FalhaDeCorte('trecho_invalido', `O vídeo passaria de ${DURACAO_MAXIMA_S} s. Escolha um trecho menor.`);
  }
}

function escolherLimites({ palavras, risos, lida }: Gravacao, { de_s, ate_s }: Pedido): Intervalo {
  const duracao = lida.origem.duracao_s;
  const fora =
    (de_s !== undefined && de_s >= duracao) ||
    (ate_s !== undefined && (ate_s > duracao + FOLGA_DO_FIM_S || ate_s <= (de_s ?? 0)));
  if (fora) throw new FalhaDeCorte('trecho_invalido', `O trecho precisa estar dentro dos ${duracao} s do original.`);
  const limites = definirLimites({ palavras, risos, de_s, ate_s: ate_s && Math.min(ate_s, duracao) });
  if (!limites || !listarPalavrasDoTrecho(palavras, limites).length) {
    throw new FalhaDeCorte('sem_palavras', 'Não há palavra no trecho.');
  }
  // Os picos só aumentam o vídeo: se já passa do limite sem eles, nem o som é lido.
  recusarLongo(listarTrechosQueFicam({ palavras, risos, picos: [], de_s: limites.de, ate_s: limites.ate }));
  return limites;
}

// As palavras passam para o tempo do vídeo cortado depois de agrupadas pelo tempo original.
function levarAoCorte(palavras: PalavraDoCorte[], trechos: Trecho[]): PalavraDoCorte[][] {
  return agruparPalavras(palavras).map((grupo) =>
    grupo.map((p) => ({ ...p, de: localizarNoCorte(trechos, p.de), ate: localizarNoCorte(trechos, p.ate) })),
  );
}

export async function planejarCorte(gravacao: Gravacao, pedido: Pedido, pasta: string): Promise<Plano> {
  const { risos, lida } = gravacao;
  const { de, ate } = escolherLimites(gravacao, pedido);
  const limites = { de: emQuadros(de), ate: emQuadros(ate) };
  const palavras = listarPalavrasDoTrecho(gravacao.palavras, { de, ate });
  const bruto = await extrairSomBruto(gravacao, limites, pasta);
  const volumes = medirVolumesDoArquivo(bruto);
  const picos = encontrarPicos({ volumes, inicio_s: limites.de / QUADROS_POR_SEGUNDO, palavras });
  const trechos = listarTrechosQueFicam({ palavras, risos, picos, de_s: de, ate_s: ate });
  recusarLongo(trechos);
  const { amostras, lugares } = lerTrechosDoArquivo(bruto, trechos, limites.de);
  return {
    trechos,
    limites,
    grupos: levarAoCorte(palavras, trechos),
    som: cortarSom(amostras, 1, lugares, 0),
    duracao_s: contarQuadros(trechos) / QUADROS_POR_SEGUNDO,
    cortado_s: (limites.ate - limites.de - contarQuadros(trechos)) / QUADROS_POR_SEGUNDO,
    pessoas: new Set(palavras.map((p) => p.pessoa).filter((p) => p !== null)).size,
  };
}
