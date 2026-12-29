// Teto dos efeitos sonoros: nenhum soa acima da versão que o usuário aprovou.
import type { MixagemPerfil } from '../contratos.ts';
import { PREPARO_DO_AUDIO, rodarFfmpeg } from './grafo_ffmpeg.ts';

const LUFS_MOMENTANEO_MAXIMO = -20;
const PICO_MINIMO_DO_LIMITADOR = 0.0625; // o menor que o alimiter aceita

// `corte` são os filtros que encurtam o som, para medir só o que toca.
export async function medirVolumeMomentaneoMaximo(
  arquivo: string,
  corte: string,
  opcoesDeEntrada: string[] = [],
): Promise<number | null> {
  const log = await rodarFfmpeg(
    [...opcoesDeEntrada, '-i', arquivo, '-af', `${PREPARO_DO_AUDIO},${corte}apad=pad_dur=0.5,ebur128`, '-f', 'null', '-'],
    'info',
  );
  const leituras = [...log.matchAll(/ M:\s*(-?[\d.]+)/g)].map((m) => Number(m[1]));
  const maisAlto = leituras.reduce((a, b) => Math.max(a, b), -Infinity);
  return Number.isFinite(maisAlto) ? maisAlto : null;
}

export async function limitarVolumeDoEfeito(arquivo: string, corte: string, volume: number): Promise<number> {
  const maisAlto = await medirVolumeMomentaneoMaximo(arquivo, corte);
  if (maisAlto === null) return volume;
  return Math.min(volume, 10 ** ((LUFS_MOMENTANEO_MAXIMO - maisAlto) / 20));
}

// O limitador segura o pico, também quando dois sons se somam.
export function filtroDoPicoDosEfeitos(ajustes: MixagemPerfil): string {
  const pico = Math.min(1, Math.max(PICO_MINIMO_DO_LIMITADOR, 10 ** (ajustes.efeito_pico_max_dbfs / 20)));
  return `alimiter=limit=${pico.toFixed(4)}:level=0:latency=1`;
}
