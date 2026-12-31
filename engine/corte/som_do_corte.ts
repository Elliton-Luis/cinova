// O som do corte: extrair do original, gravar o WAV e medir o volume.
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { montarFiltroDoSom } from '../audio/bruto/extrair.ts';
import { SO_ARQUIVOS_LOCAIS, type OrigemLida } from '../audio/bruto/ler_origem.ts';
import { lerResumoEbur128 } from '../render/medicoes_de_midia.ts';
import { escreverSinalDeVida, rodarFfmpeg } from './rodar_ffmpeg.ts';
import { FOLGA_DA_BUSCA_S, QUADROS_POR_SEGUNDO, TAXA_DO_SOM, type Trecho } from './tipos.ts';

// O pico pedido fica abaixo de -1 dBTP porque a compressão AAC o aumenta.
const ALVO_DE_VOLUME = 'I=-14:TP=-1.5:LRA=11';

const BYTES_DO_CABECALHO = 44;
const FORMATO_DE_PONTO_FLUTUANTE = 3;

type Original = { lida: OrigemLida; aceita_busca: boolean };

async function rodarNoSom(args: string[]): Promise<string> {
  const r = await rodarFfmpeg(args);
  if (r.codigo !== 0) throw new Error(`FFmpeg falhou no som do corte: ${r.erro}`);
  return r.erro;
}

// Com busca, a leitura começa perto do trecho: o zero do filtro anda junto, e o instante de cada amostra não muda.
function montarLeitura({ lida, aceita_busca }: Original, limites: Trecho): { busca: string[]; filtro: string } {
  const salto = aceita_busca ? Math.max(0, limites.de - FOLGA_DA_BUSCA_S * QUADROS_POR_SEGUNDO) : 0;
  const salto_s = salto / QUADROS_POR_SEGUNDO;
  const emMs = (quadro: number) => ((quadro - salto) * 1000) / QUADROS_POR_SEGUNDO;
  const filtro = montarFiltroDoSom(
    { ...lida, instante_zero_s: lida.instante_zero_s + salto_s },
    { de_ms: emMs(limites.de), ate_ms: emMs(limites.ate) },
    TAXA_DO_SOM,
  );
  const duracao_s = (limites.ate - salto) / QUADROS_POR_SEGUNDO + FOLGA_DA_BUSCA_S;
  return { busca: salto ? ['-ss', salto_s.toFixed(3), '-t', duracao_s.toFixed(3)] : [], filtro };
}

// Mono, 48 kHz, com o mesmo zero e a mesma mistura de faixas de `audio-extrair`.
export async function extrairSomBruto(original: Original, limites: Trecho, pasta: string): Promise<string> {
  const { busca, filtro } = montarLeitura(original, limites);
  const bruto = path.join(pasta, 'original.f32');
  await rodarNoSom([
    '-v', 'error', '-copyts', ...SO_ARQUIVOS_LOCAIS, ...busca, '-i', original.lida.origem.caminho,
    '-filter_complex', `${escreverSinalDeVida('[0:a:0]', 'som')};${filtro}`, '-map', '[som]', '-ac', '1', '-ar', String(TAXA_DO_SOM), '-f', 'f32le', bruto,
  ]);
  return bruto;
}

export function gravarWav(arquivo: string, amostras: Float32Array): void {
  const cabecalho = Buffer.alloc(BYTES_DO_CABECALHO);
  cabecalho.write('RIFF', 0);
  cabecalho.writeUInt32LE(BYTES_DO_CABECALHO - 8 + amostras.byteLength, 4);
  cabecalho.write('WAVEfmt ', 8);
  cabecalho.writeUInt32LE(16, 16);
  cabecalho.writeUInt16LE(FORMATO_DE_PONTO_FLUTUANTE, 20);
  cabecalho.writeUInt16LE(1, 22);
  cabecalho.writeUInt32LE(TAXA_DO_SOM, 24);
  cabecalho.writeUInt32LE(TAXA_DO_SOM * 4, 28);
  cabecalho.writeUInt16LE(4, 32);
  cabecalho.writeUInt16LE(32, 34);
  cabecalho.write('data', 36);
  cabecalho.writeUInt32LE(amostras.byteLength, 40);
  writeFileSync(arquivo, Buffer.concat([cabecalho, new Uint8Array(amostras.buffer)]));
}

// O volume do vídeo pronto, pela mesma vigia dos outros passos.
export async function medirVolume(video: string) {
  const log = await rodarNoSom(['-hide_banner', '-nostats', '-i', video, '-vn', '-af', 'ebur128=peak=true', '-f', 'null', '-']);
  return lerResumoEbur128(log);
}

// Primeira passada do `loudnorm`: mede e devolve o filtro da segunda.
export async function montarFiltroDeVolume(wav: string): Promise<string> {
  const log = await rodarNoSom([
    '-hide_banner', '-nostats', '-i', wav, '-af', `loudnorm=${ALVO_DE_VOLUME}:print_format=json`, '-f', 'null', '-',
  ]);
  const medida = JSON.parse(log.slice(log.lastIndexOf('{'), log.lastIndexOf('}') + 1)) as Record<string, string>;
  // Silêncio não tem volume para medir.
  if (!Number.isFinite(Number(medida.input_i))) return 'anull';
  return [
    `loudnorm=${ALVO_DE_VOLUME}`,
    `measured_I=${medida.input_i}`,
    `measured_TP=${medida.input_tp}`,
    `measured_LRA=${medida.input_lra}`,
    `measured_thresh=${medida.input_thresh}`,
    `offset=${medida.target_offset}`,
    'linear=true',
  ].join(':');
}
