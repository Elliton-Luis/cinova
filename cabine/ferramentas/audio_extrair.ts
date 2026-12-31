import { extrairSom } from '../../engine/audio/bruto/extrair.ts';
import { FalhaDeExtracao } from '../../engine/audio/bruto/falha_de_extracao.ts';
import { exigirOriginal, lerLive } from '../../engine/live/ler_live.ts';
import { ensinarACorrigir } from './como_corrigir_a_extracao.ts';
import { FalhaDaFerramenta } from './falha.ts';
import { traduzirFalhaDaLive } from './falhas_da_live.ts';
import type { Contexto, Entrada, Ferramenta, Retorno } from './tipos.ts';

async function executar(entrada: Entrada, contexto: Contexto): Promise<Retorno> {
  try {
    const { repetido, varias_faixas, ...som } = await extrairSom({
      live: entrada.live as string,
      de_s: entrada.de_s as number | undefined,
      ate_s: entrada.ate_s as number | undefined,
    }, contexto.progresso);
    return {
      resultado: repetido ? { ...som, repetido } : som,
      avisos: varias_faixas ? ['varias_faixas'] : [],
      proximo: `npm run -s cli -- audio-transcrever --audio="${som.audio}"`,
    };
  } catch (falha) {
    if (!(falha instanceof FalhaDeExtracao)) throw traduzirFalhaDaLive(falha);
    const original = exigirOriginal(lerLive(entrada.live as string));
    throw new FalhaDaFerramenta(falha.codigo, falha.message, ensinarACorrigir(falha.codigo, original));
  }
}

export const audioExtrair: Ferramenta = {
  nome: 'audio-extrair',
  descricao: 'Tira o som de um vídeo ou áudio, num arquivo pequeno, pronto para transcrever.',
  parametros: [
    { nome: 'live', tipo: 'texto', obrigatorio: true, descricao: 'O nome ou o caminho da pasta em lives/.' },
    { nome: 'de_s', tipo: 'numero', minimo: 0, descricao: 'Começo do trecho, em segundos.' },
    { nome: 'ate_s', tipo: 'numero', minimo: 0, descricao: 'Fim do trecho, em segundos.' },
  ],
  exemplo: 'npm run -s cli -- audio-extrair --live=<nome>',
  gasta: false,
  executar,
};
