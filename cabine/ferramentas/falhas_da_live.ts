import { DIR_INPUT_LIVES } from '../../engine/caminhos.ts';
import { FalhaDaLive, type CodigoDaLive } from '../../engine/live/falha_da_live.ts';
import { FalhaDaFerramenta } from './falha.ts';

const GUARDAR = 'npm run -s cli -- live-guardar --arquivo="<video>"';

const COMO_CORRIGIR: Record<CodigoDaLive, string> = {
  live_invalida: `Use uma pasta de lives/ com o live.json sem erro. Não apague o vídeo. Para criar uma: ${GUARDAR}`,
  original_sumiu: 'Ponha o vídeo original de volta na pasta da live, com o nome que o live.json diz.',
  fora_de_input: `Mova o arquivo para "${DIR_INPUT_LIVES}" e execute de novo com o caminho novo.`,
  arquivo_em_uso: 'Espere o outro programa terminar de gravar ou feche-o, e execute de novo.',
  arquivo_invalido: 'Use o arquivo de vídeo, não um atalho.',
  marca_invalida: 'Use o nome da pasta em marcas/, por exemplo --marca=minha_marca.',
};

// Outra falha passa sem mudança.
export function traduzirFalhaDaLive(falha: unknown): unknown {
  if (!(falha instanceof FalhaDaLive)) return falha;
  return new FalhaDaFerramenta(falha.codigo, falha.message, COMO_CORRIGIR[falha.codigo]);
}
