import type { CodigoDaExtracao } from '../../engine/audio/bruto/falha_de_extracao.ts';

const COMO_CORRIGIR: Record<Exclude<CodigoDaExtracao, 'tempo_quebrado'>, string> = {
  sem_som: 'Use um vídeo ou áudio que tenha som.',
  arquivo_invalido: 'Confira se o arquivo é um vídeo ou áudio inteiro, que abre num tocador.',
  trecho_invalido: 'Use `de_s` menor que `ate_s`, os dois dentro da duração do arquivo.',
};

export function ensinarACorrigir(codigo: CodigoDaExtracao, arquivo: string): string {
  if (codigo !== 'tempo_quebrado') return COMO_CORRIGIR[codigo];
  const novo = `${arquivo.replace(/\.[^.\\/]*$/, '')}_refeito.mp4`;
  return `Refaça o arquivo, sem recodificar, e use o novo: ffmpeg -i "${arquivo}" -map "0:v?" -map 0:a -c copy "${novo}"`;
}
