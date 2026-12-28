// Prepara o que a montagem final desenha por cima das cenas: legenda, canal, progresso e o .srt.
import { copyFileSync, mkdirSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { gerarLegendasAss, listarTrechosEmLinhas } from '../audio/legendas_ass.ts';
import { gerarAssEmFrases, gerarSrt, listarTrechosDoVideo } from '../audio/legendas_em_frases.ts';
import { DIR_FONTES } from '../caminhos.ts';
import type { TimelineProjeto } from '../contratos.ts';
import { listarTrechosDaTira } from '../roteiro/tira_de_legenda.ts';
import { gerarCamadasAss, type Tela, type TrechoDoVideo } from './camadas_ass.ts';

export const PASTA_DAS_FONTES = 'fontes_legenda';
const ARQUIVO_DE_FONTE = /\.(ttf|otf)$/i;

export type Sobreposicoes = { legendasAss: string | null; camadasAss: string | null; fontesDoProjeto: boolean };

function copiarFontes(pasta: string): void {
  const destino = path.join(pasta, PASTA_DAS_FONTES);
  mkdirSync(destino, { recursive: true });
  // Vão todas: o perfil.json diz a família, e o libass a acha pelo nome.
  for (const fonte of readdirSync(DIR_FONTES).filter((f) => ARQUIVO_DE_FONTE.test(f))) copyFileSync(path.join(DIR_FONTES, fonte), path.join(destino, fonte));
}

// `tl` traz só as falas do trecho; `trecho` diz onde ele fica no vídeo inteiro.
function gerarLegenda(tl: TimelineProjeto, pasta: string, tela: Tela): string | null {
  if (!tl.legendas || tl.legenda.modo !== 'editorial_limpa' || tl.falas.length === 0) return null;
  const saida = path.join(pasta, 'legendas.ass');
  const gerar = tl.legenda.estilo === 'frases' ? gerarAssEmFrases : gerarLegendasAss;
  gerar(tl, saida, tela.largura, tela.altura);
  return saida;
}

export function prepararSobreposicoes(
  completa: TimelineProjeto,
  doTrecho: TimelineProjeto,
  pasta: string,
  tela: Tela,
  trecho: TrechoDoVideo,
): Sobreposicoes {
  copiarFontes(pasta);
  const camadas = path.join(pasta, 'camadas.ass');
  return {
    legendasAss: gerarLegenda(doTrecho, pasta, tela),
    camadasAss: gerarCamadasAss(completa, camadas, tela, trecho) ? camadas : null,
    fontesDoProjeto: completa.legenda.estilo === 'frases',
  };
}

// O .srt segue a legenda que o perfil.json põe na tela.
function listarTrechosDaLegenda(tl: TimelineProjeto) {
  if (tl.legenda.modo === 'tira_papel') return listarTrechosDaTira(tl.falas, tl.formato.fps, tl.formato.altura > tl.formato.largura);
  return tl.legenda.estilo === 'frases' ? listarTrechosDoVideo(tl) : listarTrechosEmLinhas(tl);
}

export function escreverSrtAoLado(tl: TimelineProjeto, saidaMp4: string): void {
  const saida = saidaMp4.replace(/\.[^./\\]+$/, '') + '.srt';
  // Sem falas não há texto: um .srt que já existe é de outra origem e fica.
  if (tl.falas.length === 0) return;
  gerarSrt(tl, saida, listarTrechosDaLegenda(tl));
}
