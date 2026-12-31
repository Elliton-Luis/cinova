import { copyFileSync, mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { DIR_FONTES } from '../caminhos.ts';
import { codificarCorte } from './codificar_corte.ts';
import { escolherMascara } from './conferir_mascara.ts';
import { escreverLegenda } from './legenda_do_corte.ts';
import { lerGravacao, type Gravacao } from './ler_gravacao.ts';
import { planejarCorte, type Plano } from './planejar_corte.ts';
import { publicarCorte } from './publicar_corte.ts';
import { gravarWav, medirVolume, montarFiltroDeVolume } from './som_do_corte.ts';
import { contarQuadros } from './trechos_que_ficam.ts';
import { QUADROS_POR_SEGUNDO, type EstiloDoCorte } from './tipos.ts';
import { disporTitulo } from './titulo_do_corte.ts';

const DURACAO_RECOMENDADA_S = { minima: 15, maxima: 60 };
const VOLUME_ALVO_LUFS = -14;
const FOLGA_DO_VOLUME_LUFS = 1;
const PICO_MAXIMO_DBTP = -1;

export type PedidoDeCorte = {
  palavras: string;
  titulo: string;
  de_s?: number;
  ate_s?: number;
  mascara?: string;
  estilo: EstiloDoCorte;
  progresso: (porcento: number) => void;
};

export type AvisoDoCorte = 'duracao' | 'volume' | 'sem_mascara';

export type CorteMontado = {
  video: string;
  duracao_s: number;
  cortado_s: number;
  pessoas: number;
  lufs: number | null;
  pico_dbtp: number | null;
  avisos: AvisoDoCorte[];
};

// O FFmpeg roda na pasta temporária: o filtro `ass` não aceita `C:\` no caminho.
function prepararPasta(pasta: string, plano: Plano, { titulo, estilo }: PedidoDeCorte): void {
  mkdirSync(path.join(pasta, 'fontes'));
  copyFileSync(path.join(DIR_FONTES, estilo.arquivo_da_fonte), path.join(pasta, 'fontes', estilo.arquivo_da_fonte));
  const { grupos, duracao_s, som } = plano;
  writeFileSync(path.join(pasta, 'legenda.ass'), escreverLegenda({ grupos, titulo, duracao_s, estilo }), 'utf-8');
  gravarWav(path.join(pasta, 'corte.wav'), som);
}

const tresCasas = (valor: number) => Math.round(valor * 1000) / 1000;

async function gravarVideo(gravacao: Gravacao, pedido: PedidoDeCorte, mascara: string | undefined, pasta: string) {
  const plano = await planejarCorte(gravacao, pedido, pasta);
  prepararPasta(pasta, plano, pedido);
  const filtroDeVolume = await montarFiltroDeVolume(path.join(pasta, 'corte.wav'));
  const { live, arquivo_de_palavras } = gravacao;
  const publicado = await publicarCorte(live.pasta, pedido.titulo, async (saida) => {
    await codificarCorte({
      video: gravacao.lida.origem.caminho,
      aceita_busca: gravacao.aceita_busca,
      instante_zero_s: gravacao.lida.instante_zero_s,
      matriz_de_cor: gravacao.matriz_de_cor,
      trechos: plano.trechos,
      limites: plano.limites,
      quadros: contarQuadros(plano.trechos),
      mascara,
      filtroDeVolume,
      pasta,
      saida,
      progresso: pedido.progresso,
    });
    const medida = await medirVolume(saida);
    return {
      titulo: pedido.titulo,
      de_s: tresCasas(plano.limites.de / QUADROS_POR_SEGUNDO),
      ate_s: tresCasas(plano.limites.ate / QUADROS_POR_SEGUNDO),
      palavras: arquivo_de_palavras,
      marca: live.ficha.marca,
      mascara: mascara ? path.basename(mascara) : null,
      duracao_s: tresCasas(plano.duracao_s),
      lufs: medida.lufs_integrado,
      pico_dbtp: medida.true_peak_dbtp,
    };
  });
  return { ...publicado, plano };
}

function listarAvisos(duracao_s: number, lufs: number | null, pico: number | null, temMascara: boolean) {
  const avisos: AvisoDoCorte[] = [];
  const { minima, maxima } = DURACAO_RECOMENDADA_S;
  if (duracao_s < minima || duracao_s > maxima) avisos.push('duracao');
  const foraDoAlvo = lufs === null || Math.abs(lufs - VOLUME_ALVO_LUFS) > FOLGA_DO_VOLUME_LUFS;
  if (foraDoAlvo || (pico ?? 0) > PICO_MAXIMO_DBTP) avisos.push('volume');
  if (!temMascara) avisos.push('sem_mascara');
  return avisos;
}

export async function montarCorte(pedido: PedidoDeCorte): Promise<CorteMontado> {
  const gravacao = await lerGravacao(pedido.palavras);
  const mascara = await escolherMascara(pedido.mascara, gravacao.live.ficha.marca);
  disporTitulo(pedido.titulo, pedido.estilo.titulo.tamanho);
  const pasta = mkdtempSync(path.join(tmpdir(), 'corte-'));
  try {
    const { video, ficha, plano } = await gravarVideo(gravacao, pedido, mascara, pasta);
    const { duracao_s, lufs, pico_dbtp } = ficha;
    return {
      video,
      duracao_s,
      cortado_s: tresCasas(plano.cortado_s),
      pessoas: plano.pessoas,
      lufs,
      pico_dbtp,
      avisos: listarAvisos(plano.duracao_s, lufs, pico_dbtp, Boolean(mascara)),
    };
  } finally {
    rmSync(pasta, { recursive: true, force: true });
  }
}
