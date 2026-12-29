// Barramento do projetor e do chiado: cada janela com volume medido, fora do teto dos efeitos.
import { existsSync } from 'node:fs';
import type { MixagemPerfil, SomDoFilmeTimeline, TimelineProjeto } from '../contratos.ts';
import { juntarNos, PREPARO_DO_AUDIO, SR_FINAL, type GrafoDeAudio } from './grafo_ffmpeg.ts';
import { medirVolumeMomentaneoMaximo } from './teto_dos_efeitos.ts';

const ABAIXO_DA_VOZ_PADRAO_DB = 16;

async function adicionarJanela(grafo: GrafoDeAudio, s: SomDoFilmeTimeline, fps: number, alvoLufs: number): Promise<string> {
  const segundos = (quadros: number) => (quadros / fps).toFixed(3);
  // O som mais curto que a janela repete.
  const entrada = ['-stream_loop', '-1', '-t', segundos(s.duracao)];
  const maisAlto = await medirVolumeMomentaneoMaximo(s.arquivo, '', entrada);
  const volume = maisAlto === null ? 0 : s.volume * 10 ** ((alvoLufs - maisAlto) / 20);
  const i = grafo.adicionar([...entrada, '-i', s.arquivo]);
  // Para cima: o som nunca começa antes da imagem.
  const atraso = Math.ceil((s.inicio * SR_FINAL) / fps);
  grafo.filtros.push(
    `[${i}:a]${PREPARO_DO_AUDIO},atrim=0:${segundos(s.duracao)},afade=t=in:d=${segundos(s.entrada)},` +
      `afade=t=out:st=${segundos(s.duracao - s.saida)}:d=${segundos(s.saida)},` +
      `volume=${volume.toFixed(5)},adelay=${atraso}S|${atraso}S[sf${i}]`,
  );
  return `[sf${i}]`;
}

export async function adicionarSomDoFilme(
  grafo: GrafoDeAudio,
  timeline: TimelineProjeto,
  lufsVoz: number,
  ajustes?: MixagemPerfil,
): Promise<string | null> {
  const alvoLufs = lufsVoz - (ajustes?.som_do_filme_abaixo_da_voz_db ?? ABAIXO_DA_VOZ_PADRAO_DB);
  const nos: string[] = [];
  for (const s of timeline.sons_do_filme ?? []) {
    if (existsSync(s.arquivo)) nos.push(await adicionarJanela(grafo, s, timeline.formato.fps, alvoLufs));
  }
  return nos.length ? juntarNos(grafo, nos, 'som_do_filme') : null;
}
