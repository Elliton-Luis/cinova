// Quantas vezes cada arquivo do acervo apareceu nos últimos vídeos. Sem disco e sem histórico gravado.
import type { RoteiroParsed } from '../contratos.ts';
import { listarImagensDaCena } from './imagens_das_cenas.ts';

export const PROJETOS_NA_MEMORIA = 5;

export type RoteiroDeProjeto = { projeto: string; perfil: string; roteiro: RoteiroParsed };

export const normalizarCaminhoDoAcervo = (citado: string): string => citado.replace(/\\/g, '/').replace(/^(\.\/)+/, '');

export function listarArquivosDoAcervo(roteiro: RoteiroParsed): { imagens: string[]; musica?: string } {
  // Fora de assets/ o nome é de cada projeto: dois "originais/a.jpg" não são a mesma imagem.
  const doAcervo = (citado: string) => citado.startsWith('assets/');
  const imagens = roteiro.cenas.flatMap(listarImagensDaCena).map(normalizarCaminhoDoAcervo).filter(doAcervo);
  const musica = normalizarCaminhoDoAcervo(roteiro.musica?.arquivo ?? '');
  return { imagens: [...new Set(imagens)], ...(doAcervo(musica) ? { musica } : {}) };
}

/** Recebe os projetos do mais novo ao mais antigo. Devolve, por arquivo, os projetos que o usaram. */
export function contarUsosDoAcervo(recentes: RoteiroDeProjeto[]): Map<string, string[]> {
  const usos = new Map<string, string[]>();
  for (const { projeto, roteiro } of recentes.slice(0, PROJETOS_NA_MEMORIA)) {
    const { imagens, musica } = listarArquivosDoAcervo(roteiro);
    for (const arquivo of [...imagens, ...(musica ? [musica] : [])]) {
      usos.set(arquivo, [...(usos.get(arquivo) ?? []), projeto]);
    }
  }
  return usos;
}
