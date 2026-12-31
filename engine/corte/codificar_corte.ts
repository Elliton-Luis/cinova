import path from 'node:path';
import { argumentosDoCodificador, escolherCodificadorDoFinal, type Codificador } from '../ambiente/video.ts';
import { SO_ARQUIVOS_LOCAIS } from '../audio/bruto/ler_origem.ts';
import { METADADOS_DE_COR } from '../render/composicao_mp4.ts';
import { entradaDaMascara } from './conferir_mascara.ts';
import { montarFiltroDeImagem, type PedidoDeImagem } from './filtro_de_imagem.ts';
import { rodarFfmpeg } from './rodar_ffmpeg.ts';
import { FOLGA_DA_BUSCA_S, QUADROS_POR_SEGUNDO, TAXA_DO_SOM } from './tipos.ts';

// São muitos cortes: no processador, rapidez vale mais que o arquivo menor do vídeo final dos perfis.
const ARGUMENTOS_NO_PROCESSADOR = [
  '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '19', '-maxrate', '8M', '-bufsize', '16M',
  '-pix_fmt', 'yuv420p', '-profile:v', 'high',
];

export type PedidoDeCodificacao = Omit<PedidoDeImagem, 'comMascara'> & {
  video: string;
  aceita_busca: boolean;
  mascara?: string;
  filtroDeVolume: string;
  quadros: number;
  pasta: string; // tem `corte.wav`, `legenda.ass` e `fontes/`
  saida: string;
  progresso: (porcento: number) => void;
};

function montarBusca({ limites, aceita_busca }: PedidoDeCodificacao): string[] {
  if (!aceita_busca) return [];
  const comeco = Math.max(0, limites.de / QUADROS_POR_SEGUNDO - FOLGA_DA_BUSCA_S);
  const fim = limites.ate / QUADROS_POR_SEGUNDO + FOLGA_DA_BUSCA_S;
  return ['-ss', comeco.toFixed(3), '-t', (fim - comeco).toFixed(3)];
}

function montarArgumentos(pedido: PedidoDeCodificacao, codificador: Codificador): string[] {
  const { video, mascara } = pedido;
  const naPlaca = codificador !== 'libx264';
  const filtro = montarFiltroDeImagem({ ...pedido, comMascara: Boolean(mascara) });
  return [
    '-v', 'error', '-copyts', ...SO_ARQUIVOS_LOCAIS, ...montarBusca(pedido), '-i', video,
    '-i', 'corte.wav',
    ...(mascara ? entradaDaMascara(path.resolve(mascara)) : []),
    '-filter_complex', naPlaca ? filtro.replace(/format=yuv420p\[imagem\]$/, 'format=nv12[imagem]') : filtro,
    '-map', '[imagem]', '-map', '1:a', '-af', `${pedido.filtroDeVolume},aresample=${TAXA_DO_SOM}`,
    '-r', String(QUADROS_POR_SEGUNDO), '-frames:v', String(pedido.quadros),
    ...(naPlaca ? argumentosDoCodificador(codificador) : ARGUMENTOS_NO_PROCESSADOR), ...METADADOS_DE_COR,
    // O `coder` padrão do AAC entra em laço sem fim em alguns sons mono a 192k (visto no FFmpeg 9.1).
    '-c:a', 'aac', '-aac_coder', 'fast', '-b:a', '192k',
    // Título, autor, local e capítulos do original não vão para o vídeo publicado.
    '-map_metadata', '-1', '-map_chapters', '-1', '-movflags', '+faststart', '-f', 'mp4', pedido.saida,
  ];
}

export async function codificarCorte(pedido: PedidoDeCodificacao): Promise<void> {
  const { pasta: cwd, quadros } = pedido;
  const aoAndar = (quadro: number) => pedido.progresso((quadro / quadros) * 100);
  const rodar = (codificador: Codificador) => rodarFfmpeg(montarArgumentos(pedido, codificador), { cwd, aoAndar });

  const escolhido = await escolherCodificadorDoFinal();
  // Placa que falha ou para: o processador assume.
  let r = await rodar(escolhido).catch((falha) => {
    if (escolhido === 'libx264') throw falha;
    return undefined;
  });
  if (r?.codigo !== 0 && escolhido !== 'libx264') r = await rodar('libx264');
  if (r?.codigo !== 0) throw new Error(`FFmpeg falhou ao montar o corte: ${r?.erro}`);
}
