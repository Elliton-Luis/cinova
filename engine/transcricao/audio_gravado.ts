// Só o som que `audio-extrair` grava pode sair do PC, e os arquivos da transcrição ficam ao lado dele.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { executarProcesso } from '../ambiente/processos.ts';
import { reconhecerArquivoDaLive } from '../live/ler_live.ts';
import { VERSAO_DA_TRANSCRICAO } from './tipos.ts';

const NOME_DO_SOM = /^som(?:_(\d+)_(\d+))?\.ogg$/;
const MS_POR_SEGUNDO = 1_000;

export type AudioGravado = { caminho: string; pasta: string; id: string; nome: string; inicio_s: number };

// Devolve undefined quando o arquivo não é um som de `lives/<pasta>/som/`.
// Vale o caminho real: um atalho leva à mesma marca e às mesmas palavras, e o áudio não é pago de novo.
export function reconhecerAudioGravado(caminho: string): AudioGravado | undefined {
  const achado = reconhecerArquivoDaLive(caminho, 'som', NOME_DO_SOM);
  if (!achado) return undefined;
  const { live, nome } = achado;
  const inicio_s = Number(NOME_DO_SOM.exec(nome)![1] ?? 0) / MS_POR_SEGUNDO;
  return { caminho: achado.caminho, pasta: path.join(live.pasta, 'transcricao'), id: live.ficha.id, nome, inicio_s };
}

// Lê o conteúdo, não o nome: um vídeo renomeado para `som.ogg` não passa.
// Devolve a duração, ou undefined quando o arquivo não é um Ogg só com som.
export async function medirSomOgg(caminho: string): Promise<number | undefined> {
  const { codigo, saida } = await executarProcesso('ffprobe', [
    '-v', 'error', '-show_entries', 'format=format_name,duration:stream=codec_type', '-of', 'json', caminho,
  ]);
  if (codigo !== 0) return undefined;
  const { format, streams = [] } = JSON.parse(saida) as {
    format?: { format_name?: string; duration?: string };
    streams?: { codec_type?: string }[];
  };
  const soSom = streams.length > 0 && streams.every((faixa) => faixa.codec_type === 'audio');
  const duracao_s = Number(format?.duration);
  return format?.format_name === 'ogg' && soSom && duracao_s > 0 ? duracao_s : undefined;
}

// Os bytes do som não entram: outro FFmpeg, em outro computador, gera outros bytes e o envio seria pago de novo.
export function calcularChave(id: string, nomeDoSom: string, idioma: string): string {
  return createHash('sha1')
    .update(JSON.stringify([id, nomeDoSom, idioma, VERSAO_DA_TRANSCRICAO]))
    .digest('hex')
    .slice(0, 12);
}

export function lerAudio(audio: AudioGravado, idioma: string) {
  const chave = calcularChave(audio.id, audio.nome, idioma);
  return {
    bytes: readFileSync(audio.caminho),
    arquivoDePalavras: path.join(audio.pasta, `palavras_${chave}.json`),
    arquivoDoTrabalho: path.join(audio.pasta, `trabalho_${chave}.json`),
  };
}
