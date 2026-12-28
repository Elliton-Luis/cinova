// As duas gravações da ficha. Cada uma lê, muda e grava o índice com a trava dele.
import { existsSync } from 'node:fs';
import path from 'node:path';
import { ARQ_INDICE_ASSETS, RAIZ_DADOS } from '../caminhos.ts';
import { medirAudioEbur128, medirDuracaoAudio, medirVideoFfprobe } from '../render/medicoes_de_midia.ts';
import { carregarIndiceAcervo, salvarIndiceAcervo, type ItemAcervo } from './acervo.ts';
import { descreverCampos, lerCampoDaFicha, type FichaDoAcervo } from './ficha_do_acervo.ts';
import { comTrava } from './trava_de_arquivo.ts';
import { normalizarCaminhoDoAcervo } from './uso_do_acervo.ts';

/** Grava os campos de um item, pelo id ou pelo caminho. Um campo recusado não deixa gravar nenhum. */
export function anotarNaFicha(citado: string, campos: [campo: string, valor: string][]): void {
  const caminho = normalizarCaminhoDoAcervo(citado);
  comTrava(ARQ_INDICE_ASSETS, () => {
    const indice = carregarIndiceAcervo();
    const item = indice.itens.find((i) => i.id === citado || i.caminho_relativo === caminho);
    if (!item) throw new Error(`Item "${citado}" não está no acervo. Campos da ficha: ${descreverCampos()}.`);
    const novos = campos.map(([campo, valor]) => lerCampoDaFicha(item.tipo, campo, valor));
    item.ficha = Object.assign({ ...item.ficha }, ...novos) as FichaDoAcervo;
    salvarIndiceAcervo(indice);
  });
}

async function medirImagem(arquivo: string): Promise<FichaDoAcervo> {
  const { largura, altura } = await medirVideoFfprobe(arquivo);
  return { ...(largura ? { largura } : {}), ...(altura ? { altura } : {}) };
}

async function medirMusica(arquivo: string, ficha: FichaDoAcervo): Promise<FichaDoAcervo> {
  const medidas: FichaDoAcervo = {};
  if (ficha.lufs === undefined) {
    const { lufs_integrado } = await medirAudioEbur128(arquivo);
    if (lufs_integrado !== null) medidas.lufs = lufs_integrado;
  }
  if (ficha.duracao_s === undefined) {
    const duracao = await medirDuracaoAudio(arquivo);
    if (duracao > 0) medidas.duracao_s = Math.round(duracao * 10) / 10;
  }
  return medidas;
}

function faltaMedida({ tipo, ficha = {} }: ItemAcervo): boolean {
  if (tipo === 'imagem') return ficha.largura === undefined || ficha.altura === undefined;
  return tipo === 'musica' && (ficha.lufs === undefined || ficha.duracao_s === undefined);
}

/** Preenche só as medidas que faltam. Devolve quantos itens mudaram e os que não deu para medir. */
export async function medirAcervo(): Promise<{ medidos: number; falhas: string[] }> {
  const medidas = new Map<string, FichaDoAcervo>();
  const falhas: string[] = [];
  for (const item of carregarIndiceAcervo().itens.filter(faltaMedida)) {
    const arquivo = path.join(RAIZ_DADOS, item.caminho_relativo);
    let medida: FichaDoAcervo = {};
    try {
      if (existsSync(arquivo)) {
        medida = item.tipo === 'imagem' ? await medirImagem(arquivo) : await medirMusica(arquivo, item.ficha ?? {});
      }
    } catch {
      medida = {};
    }
    if (Object.keys(medida).length) medidas.set(item.id, medida);
    else falhas.push(item.caminho_relativo);
  }
  if (medidas.size) gravarMedidas(medidas);
  return { medidos: medidas.size, falhas };
}

// A trava só vale para a gravação: a medida demora e acontece antes, sem ela.
function gravarMedidas(medidas: Map<string, FichaDoAcervo>): void {
  comTrava(ARQ_INDICE_ASSETS, () => {
    const indice = carregarIndiceAcervo();
    for (const item of indice.itens) {
      const medida = medidas.get(item.id);
      // O que já está gravado vale mais que a medida.
      if (medida) item.ficha = { ...medida, ...item.ficha };
    }
    salvarIndiceAcervo(indice);
  });
}
