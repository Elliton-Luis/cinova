import { existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import type { MixagemPerfil, SomTimeline, TimelineProjeto } from '../contratos.ts';
import { adicionarVoz } from './barramento_de_voz.ts';
import {
  criarGrafo,
  gravarNo,
  juntarNos,
  PREPARO_DO_AUDIO,
  rodarFfmpeg,
  SR_FINAL,
  type GrafoDeAudio,
} from './grafo_ffmpeg.ts';
import { abaixarNaFala, montarReforcoDaMusica, type ColocarMusica, type Reforco } from './musica_na_pausa.ts';
import {
  escolherVolumeDaMusica,
  filtroDaReducao,
  filtroDasPontas,
  montarMusicaContinua,
} from './musica_de_fundo.ts';
import { adicionarSomDoFilme } from './som_do_filme.ts';
import { filtroDoPicoDosEfeitos, limitarVolumeDoEfeito } from './teto_dos_efeitos.ts';

const REDUCAO_PADRAO_DA_MUSICA = 'sidechaincompress=threshold=0.015:ratio=10:attack=20:release=500:makeup=1';

type Pedido = {
  timeline: TimelineProjeto;
  pastaIntermediarios: string;
  totalSeg: number;
  lufsVoz: number;
  ajustes?: MixagemPerfil;
};

async function adicionarEfeito(grafo: GrafoDeAudio, s: SomTimeline, pedido: Pedido): Promise<string> {
  const { fps } = pedido.timeline.formato;
  const durS = s.duracao ? s.duracao / fps : 0;
  const corte = durS
    ? `atrim=0:${durS.toFixed(3)},afade=t=out:st=${Math.max(0, durS - 0.5).toFixed(3)}:d=0.5,`
    : '';
  const volume = pedido.ajustes ? await limitarVolumeDoEfeito(s.arquivo, corte, s.volume) : s.volume;
  const i = grafo.adicionar(['-i', s.arquivo]);
  const atrasoMs = Math.round((s.inicio / fps) * 1000);
  grafo.filtros.push(`[${i}:a]${PREPARO_DO_AUDIO},${corte}volume=${volume.toFixed(3)},adelay=${atrasoMs}|${atrasoMs}[s${i}]`);
  return `[s${i}]`;
}

// Barramento de efeitos. Com o bloco `mixagem`, o pico fica no teto aprovado.
async function adicionarEfeitos(grafo: GrafoDeAudio, pedido: Pedido): Promise<string | null> {
  const nos: string[] = [];
  for (const s of pedido.timeline.sons) {
    if (existsSync(s.arquivo)) nos.push(await adicionarEfeito(grafo, s, pedido));
  }
  if (!nos.length) return null;
  const barramento = juntarNos(grafo, nos, 'fx_raw');
  if (!pedido.ajustes) return barramento;
  const T = pedido.totalSeg.toFixed(3);
  grafo.filtros.push(`${barramento}apad,atrim=0:${T},${filtroDoPicoDosEfeitos(pedido.ajustes)}[fx_teto]`);
  return '[fx_teto]';
}

// Mede a faixa contra a voz antes da mixagem final.
async function adicionarMusicaMedida(grafo: GrafoDeAudio, faixaAbs: string, ajustes: MixagemPerfil, pedido: Pedido) {
  const { timeline, pastaIntermediarios, totalSeg } = pedido;
  mkdirSync(pastaIntermediarios, { recursive: true });
  const musicaWav = path.join(pastaIntermediarios, 'musica_continua.wav');
  await montarMusicaContinua(faixaAbs, totalSeg, musicaWav);

  const grafoDaVoz = criarGrafo();
  const voz = await adicionarVoz(grafoDaVoz, timeline, pastaIntermediarios, pedido.lufsVoz);
  const vozWav = voz ? path.join(pastaIntermediarios, 'barramento_voz.wav') : null;
  if (voz && vozWav) await gravarNo(grafoDaVoz, voz, vozWav);

  const escolha = await escolherVolumeDaMusica({
    musicaWav,
    vozWav,
    falas: timeline.falas,
    fps: timeline.formato.fps,
    ajustes,
    volumeDoRoteiro: timeline.musica?.medir_volume ? undefined : timeline.musica?.volume,
  });
  const colocar: ColocarMusica = (destino) => {
    const i = destino.adicionar(['-i', musicaWav]);
    destino.filtros.push(`[${i}:a]volume=${escolha.volume.toFixed(5)}[mus]`);
    return '[mus]';
  };
  return { colocar, musica_abaixo_da_voz_db: escolha.musica_abaixo_da_voz_db };
}

async function prepararMusica(grafo: GrafoDeAudio, faixaAbs: string | undefined, pedido: Pedido) {
  const { timeline, ajustes, totalSeg } = pedido;
  if (!faixaAbs || !existsSync(faixaAbs) || !timeline.musica) return null;
  if (ajustes) return adicionarMusicaMedida(grafo, faixaAbs, ajustes, pedido);
  const { volume } = timeline.musica;
  const colocar: ColocarMusica = (destino) => {
    const i = destino.adicionar(['-stream_loop', '-1', '-i', faixaAbs]);
    destino.filtros.push(
      `[${i}:a]${PREPARO_DO_AUDIO},atrim=0:${totalSeg.toFixed(3)},volume=${volume.toFixed(3)},${filtroDasPontas(totalSeg)}[mus]`,
    );
    return '[mus]';
  };
  return { colocar, musica_abaixo_da_voz_db: undefined };
}

// `reforco`: o que sobe a música nas pausas.
type Barramentos = { voz: string | null; musica: string | null; efeitos: string | null; reforco: Reforco | null };

// Com voz, a música abaixa na fala. Os efeitos aprovados não abaixam: só os dos outros perfis.
function ligarNaVoz(grafo: GrafoDeAudio, { voz, musica, efeitos, reforco }: Barramentos, ajustes?: MixagemPerfil): string[] {
  const abaixaEfeitos = Boolean(efeitos) && !ajustes;
  if (!voz) return [efeitos, musica].filter((no): no is string => no !== null);
  const ramos = 1 + (musica ? 1 : 0) + (abaixaEfeitos ? 1 : 0);
  const finais: string[] = [];
  if (ramos === 1) finais.push(voz);
  else {
    grafo.filtros.push(`${voz}asplit=${ramos}[voz0]${musica ? '[sc_mus]' : ''}${abaixaEfeitos ? '[sc_fx]' : ''}`);
    finais.push('[voz0]');
  }
  if (musica) finais.push(abaixarNaFala(grafo, musica, ajustes ? filtroDaReducao(ajustes) : REDUCAO_PADRAO_DA_MUSICA, reforco));
  if (abaixaEfeitos) {
    grafo.filtros.push(`${efeitos}[sc_fx]sidechaincompress=threshold=0.04:ratio=3:attack=15:release=280:makeup=1[fx_duck]`);
    finais.push('[fx_duck]');
  } else if (efeitos) finais.push(efeitos);
  return finais;
}

async function gravarSaida(grafo: GrafoDeAudio, finais: string[], pedido: Pedido, saidaWavAbs: string): Promise<void> {
  const limiteAmostras = Math.max(1, Math.round(pedido.totalSeg * SR_FINAL));
  // Sem `level=0` o limitador sobe o volume todo, e o teto dos efeitos deixaria de valer.
  const limitador = pedido.ajustes ? 'alimiter=limit=0.8:level=0:latency=1' : 'alimiter=limit=0.84:latency=1';
  grafo.filtros.push(
    `${finais.join('')}amix=inputs=${finais.length}:normalize=0:duration=longest,apad,atrim=end_sample=${limiteAmostras},${limitador}[saida]`,
  );
  await rodarFfmpeg([
    ...grafo.entradas,
    '-filter_complex',
    grafo.filtros.join(';'),
    '-map',
    '[saida]',
    '-ar',
    String(SR_FINAL),
    '-ac',
    '2',
    saidaWavAbs,
  ]);
}

// Mixa voz (audio unico ElevenLabs OU clipes TTS) + foley + musica opcional com sidechain ducking.
// Salva audio_final.wav em 48 kHz estereo (preservado no projeto mesmo apos limpeza de intermediarios).
export async function mixarAudioProjeto(
  timeline: TimelineProjeto,
  pastaIntermediarios: string,
  saidaWavAbs: string,
  caminhoMusicaAbs?: string,
  lufsVoz = -16,
  ajustes?: MixagemPerfil,
): Promise<{ musica_abaixo_da_voz_db?: number }> {
  mkdirSync(path.dirname(saidaWavAbs), { recursive: true });
  const totalSeg = timeline.duracao / timeline.formato.fps;
  const pedido: Pedido = { timeline, pastaIntermediarios, totalSeg, lufsVoz, ajustes };

  const grafo = criarGrafo();
  const voz = await adicionarVoz(grafo, timeline, pastaIntermediarios, lufsVoz);
  const efeitos = await adicionarEfeitos(grafo, pedido);
  const musica = await prepararMusica(grafo, caminhoMusicaAbs, pedido);
  const reforco = musica ? await montarReforcoDaMusica(timeline.pausas, musica.colocar, pedido) : null;

  const somDoFilme = await adicionarSomDoFilme(grafo, timeline, lufsVoz, ajustes);

  if (!voz && !efeitos && !musica && !somDoFilme) {
    await rodarFfmpeg(['-f', 'lavfi', '-i', `anullsrc=r=${SR_FINAL}:cl=stereo`, '-t', totalSeg.toFixed(3), saidaWavAbs]);
    return {};
  }

  const finais = ligarNaVoz(grafo, { voz, efeitos, musica: musica?.colocar(grafo) ?? null, reforco }, ajustes);
  // O som do filme não abaixa na fala nem passa pelo teto dos efeitos.
  if (somDoFilme) finais.push(somDoFilme);
  await gravarSaida(grafo, finais, pedido, saidaWavAbs);
  return { musica_abaixo_da_voz_db: musica?.musica_abaixo_da_voz_db };
}
