// Quanto tempo um texto precisa ficar completo na tela e quanto o começo de uma cena pode ficar vazio.
import type { TempoDaCena } from './tempo_dos_elementos.ts';

const LEITURA_MINIMA_S = 1.5;
const LEITURA_POR_PALAVRA_S = 0.3;
// O texto sobe depois de entrar: só então está completo.
export const ANIMACAO_DO_TEXTO_S = 0.5;
export const VAZIO_TOLERADO_S = 0.5;
export const SEGURAR_A_CENA_ATE_S = 1.5;
export const CITACAO_COMPLETA_MINIMA_S = 1.2;
export const CITACAO_COBRE_O_TEXTO_ATE_S = 1;

export const segundosDeLeitura = (texto: string): number =>
  Math.max(LEITURA_MINIMA_S, LEITURA_POR_PALAVRA_S * texto.split(/\s+/).filter(Boolean).length);

/** Último quadro em que o texto pode entrar e ainda ser lido antes de `fim`, o corte da cena. */
export const ultimaEntradaParaLer = (texto: string, { duracao, fps }: TempoDaCena, fim = duracao): number =>
  Math.max(0, fim - Math.ceil((segundosDeLeitura(texto) + ANIMACAO_DO_TEXTO_S) * fps));

/** Maior vazio que o começo da cena aceita sem mudar o tempo do que ela mostra. */
export const limiteDoVazio = ({ fps, semSegurar }: TempoDaCena): number =>
  Math.round((semSegurar ? VAZIO_TOLERADO_S : SEGURAR_A_CENA_ATE_S) * fps);
