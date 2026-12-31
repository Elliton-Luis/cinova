import { escreverSinalDeVida } from './rodar_ffmpeg.ts';
import { ALTURA_DO_CORTE, LARGURA_DO_CORTE, QUADROS_POR_SEGUNDO, type Trecho } from './tipos.ts';

export type PedidoDeImagem = {
  trechos: Trecho[];
  limites: Trecho;
  instante_zero_s: number;
  matriz_de_cor: string;
  comMascara: boolean;
};

// A soma vira uma árvore com parênteses: a soma corrida falha com mais de 100 termos.
function somar(termos: string[]): string {
  if (termos.length === 1) return termos[0]!;
  const meio = Math.ceil(termos.length / 2);
  return `(${somar(termos.slice(0, meio))}+${somar(termos.slice(meio))})`;
}

// Só os quadros dos trechos, contados do zero do original.
function selecionarQuadros({ trechos, limites, instante_zero_s }: PedidoDeImagem): string {
  const comeco = instante_zero_s + limites.de / QUADROS_POR_SEGUNDO;
  const termos = trechos.map((t) => `between(n,${t.de - limites.de},${t.ate - 1 - limites.de})`);
  return [
    `setpts=PTS-(${comeco})/TB`,
    `fps=${QUADROS_POR_SEGUNDO}:start_time=0`,
    `tpad=stop_mode=clone:stop_duration=${(limites.ate - limites.de) / QUADROS_POR_SEGUNDO}`,
    `select='${somar(termos)}'`,
    `setpts=N/${QUADROS_POR_SEGUNDO}/TB`,
  ].join(',');
}

// O original cabe inteiro na tela, sobre ele mesmo desfocado e mais escuro.
export function montarFiltroDeImagem(pedido: PedidoDeImagem): string {
  const tela = `${LARGURA_DO_CORTE}:${ALTURA_DO_CORTE}`;
  const quadrada = `scale=w='trunc(iw*sar/2)*2':h='trunc(ih/2)*2':in_color_matrix=${pedido.matriz_de_cor}:out_color_matrix=bt709:out_range=tv,setsar=1,format=yuv420p`;
  const cadeias = [
    escreverSinalDeVida('[0:V:0]', 'video'),
    `[0:V:0]${selecionarQuadros(pedido)},${quadrada},split[a][b]`,
    `[a]scale=270:480:force_original_aspect_ratio=increase,crop=270:480,boxblur=12:2,eq=brightness=-0.12:saturation=0.9,scale=${tela}:flags=bilinear[fundo]`,
    `[b]scale=${tela}:force_original_aspect_ratio=decrease:force_divisible_by=2:flags=lanczos[video]`,
    '[fundo][video]overlay=(W-w)/2:(H-h)/2[cena]',
  ];
  if (pedido.comMascara) {
    cadeias.push('[2:v]format=rgba,scale=out_color_matrix=bt709:out_range=tv,format=yuva420p[mascara]');
    cadeias.push('[cena][mascara]overlay=0:0[marcada]');
  }
  const ultima = pedido.comMascara ? 'marcada' : 'cena';
  cadeias.push(
    `[${ultima}]setparams=range=tv:color_primaries=bt709:color_trc=bt709:colorspace=bt709,ass=legenda.ass:fontsdir=fontes,format=yuv420p[imagem]`,
  );
  return cadeias.join(';');
}
