// A faixa que o roteiro pede. Sem este aviso, um nome errado gera um vídeo sem música e ninguém percebe.
import type { RoteiroParsed } from '../contratos.ts';
import { localizarArquivoDoRoteiro } from './arquivo_do_roteiro.ts';

/** A mensagem de faixa que não existe, ou null: faixa achada, ou roteiro sem música. */
export function avisoDeMusicaAusente(roteiro: RoteiroParsed, pastaProjeto: string): string | null {
  const citada = roteiro.musica?.arquivo;
  if (!citada || localizarArquivoDoRoteiro(citada, pastaProjeto, 'audio')) return null;
  return `A música "${citada}" não existe. Corrija a linha "musica:" do roteiro ou escreva musica: nenhuma.`;
}

/** O arquivo da faixa, ou undefined sem música no roteiro. Faixa que não existe é erro. */
export function localizarMusicaDoRoteiro(roteiro: RoteiroParsed, pastaProjeto: string): string | undefined {
  const aviso = avisoDeMusicaAusente(roteiro, pastaProjeto);
  if (aviso) throw new Error(aviso);
  const citada = roteiro.musica?.arquivo;
  return citada ? (localizarArquivoDoRoteiro(citada, pastaProjeto, 'audio') ?? undefined) : undefined;
}
