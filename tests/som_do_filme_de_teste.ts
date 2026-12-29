// Apoio da T35: cada som é um tom próprio, e a presença dele se mede no WAV mixado.
import { PASTA_DADOS_TESTE, FPS, amostras, ffmpeg, nivel, pastaNova } from './ensaio_som_de_teste.ts';
import path from 'node:path';
import { mixarTimelineDoProjeto, montarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { ManifestoProjeto, PerfilVideo, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

export const DO_FILME = { ligando: 'projetor_ligando', rodando: 'projetor_rodando', chiado: 'chiado_de_filme' } as const;
export type SomDoFilme = keyof typeof DO_FILME;
export const HZ = { ligando: 3000, rodando: 5000, chiado: 7000, sino: 1500 };

// Limites em dB: acima de AUDIVEL o som toca; abaixo de MUDO não toca.
export const AUDIVEL = -75;
export const MUDO = -85;

export function gravarSonsDeMentira(): void {
  const sons: [string, number, number][] = [
    [DO_FILME.ligando, HZ.ligando, 4], [DO_FILME.rodando, HZ.rodando, 8], [DO_FILME.chiado, HZ.chiado, 8],
    ['sino', HZ.sino, 1],
  ];
  for (const [nome, hz, segundos] of sons) {
    ffmpeg(['-f', 'lavfi', '-i', `aevalsrc='0.2*sin(2*PI*${hz}*t)':s=48000:d=${segundos}`, '-ac', '2',
      path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${nome}.wav`)]);
  }
}

export const cena = (id: string, segundos: number, extra = '', tipo = 'ensaio_frase'): string =>
  `== ${id} ${tipo} | corte ${segundos}s | texto="Ideia" ${extra}`;

/** 120 s: começo, troca no segundo 60 (a 60 s das duas pontas, T38) e fim. */
export const TRECHO = [cena('c0', 60), cena('c1', 60, 'filme=troca')];

/** 20 s: começo, troca no segundo 8 (muda pela T38) e fim. */
export const CURTO = [cena('c0', 8), cena('c1', 12, 'filme=troca')];

export const roteiroDe = (cenas: string[], cabecalho: string[] = [], perfil = 'ensaio_escuro') =>
  interpretarRoteiro(['titulo: Som do filme', `perfil: ${perfil}`, `fps: ${FPS}`, 'musica: nenhuma',
    ...cabecalho, ...cenas, ''].join('\n'));

export type Mixado = { wav: string; x: Float32Array; timeline: TimelineProjeto };

export async function mixar(cenas: string[], cabecalho: string[] = [], perfil: PerfilVideo = carregarPerfil('ensaio_escuro')): Promise<Mixado> {
  const pasta = pastaNova();
  const roteiro = roteiroDe(cenas, cabecalho, perfil.id);
  const manifesto = { modo_voz: 'sem_voz', idioma: 'pt-br', caminhos: {} } as unknown as ManifestoProjeto;
  const timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pasta);
  const wav = path.join(pasta, 'audio_final.wav');
  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);
  return { wav, x: amostras(wav), timeline };
}

export const db = (m: Mixado, som: SomDoFilme | 'sino', de: number, ate: number): number =>
  nivel(m.x, [HZ[som]], de, ate);

/** Maior nível, em janelas de 50 ms: um estalo em qualquer ponto do intervalo aparece. */
export function pico(m: Mixado, som: SomDoFilme, de: number, ate: number): number {
  let maior = -Infinity;
  for (let t = de; t + 0.05 <= ate + 1e-9; t += 0.05) maior = Math.max(maior, db(m, som, t, t + 0.05));
  return maior;
}
