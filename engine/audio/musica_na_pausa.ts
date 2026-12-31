// Na pausa a música sobe até perto da voz e volta, em rampa. A redução pela voz ainda está soltando
// quando a pausa começa: por isso a pausa usa uma cópia da música que não passa por ela.
import type { PausaTimeline, TimelineProjeto } from '../contratos.ts';
import { lerLeiturasMomentaneas } from '../render/medicoes_de_midia.ts';
import { adicionarVoz } from './barramento_de_voz.ts';
import { criarGrafo, rodarFfmpeg, SR_FINAL, type GrafoDeAudio } from './grafo_ffmpeg.ts';
import { medirLufsNaFala } from './medida_na_fala.ts';

const MUSICA_ABAIXO_DA_VOZ_NA_PAUSA_DB = 8.7;
const RAMPA_S = 0.5;
const BLOCO_MOMENTANEO_S = 0.4;
const GANHO_MAXIMO_DB = 24;
const SILENCIO_LUFS = -69;
const AMOSTRAS_POR_PASSO = 480;
const ANTECIPACAO_DA_REDUCAO_S = 0.7;

export type ColocarMusica = (grafo: GrafoDeAudio) => string;
type Janela = { de: number; ate: number };
export type Reforco = { naFala: string; naPausa: string };
type Pedido = { timeline: TimelineProjeto; pastaIntermediarios: string; lufsVoz: number };

async function medirVolumeDaVoz({ timeline, pastaIntermediarios, lufsVoz }: Pedido): Promise<number | null> {
  const grafo = criarGrafo();
  const voz = await adicionarVoz(grafo, timeline, pastaIntermediarios, lufsVoz);
  return voz ? medirLufsNaFala(grafo, voz, timeline.falas, timeline.formato.fps) : null;
}

async function lerVolumeDaMusica(colocar: ColocarMusica): Promise<{ t: number; db: number }[]> {
  const grafo = criarGrafo();
  const no = colocar(grafo);
  const filtros = [...grafo.filtros, `${no}ebur128=metadata=1:framelog=quiet,ametadata=print:key=lavfi.r128.M:file=-[medida]`];
  return lerLeiturasMomentaneas(await rodarFfmpeg([...grafo.entradas, '-filter_complex', filtros.join(';'), '-map', '[medida]', '-f', 'null', '-']));
}

function calcularVolumeDaJanela(leituras: { t: number; db: number }[], { de, ate }: Janela): number | null {
  const inicio = Math.min(de + BLOCO_MOMENTANEO_S, ate - 0.1);
  const audiveis = leituras.filter((l) => l.t >= inicio && l.t <= ate && l.db > SILENCIO_LUFS).map((l) => 10 ** (l.db / 10));
  return audiveis.length ? 10 * Math.log10(audiveis.reduce((a, b) => a + b, 0) / audiveis.length) : null;
}

const montarRampa = ({ de, ate }: Janela): string => {
  const rampa = Math.min(RAMPA_S, (ate - de) / 2).toFixed(3);
  return `clip(min((t-${de.toFixed(3)})/${rampa},(${ate.toFixed(3)}-t)/${rampa}),0,1)`;
};

const emVolume = (expressao: string): string => `asetnsamples=n=${AMOSTRAS_POR_PASSO},volume=eval=frame:volume='${expressao}'`;

/** Junta a música com a fala (abaixada) e a da pausa (sem abaixar, no volume medido). */
export async function montarReforcoDaMusica(pausas: PausaTimeline[] | undefined, colocar: ColocarMusica, pedido: Pedido): Promise<Reforco | null> {
  if (!pausas?.length) return null;
  const voz = await medirVolumeDaVoz(pedido);
  if (voz === null) return null;
  const leituras = await lerVolumeDaMusica(colocar);
  const { fps } = pedido.timeline.formato;
  const trechos = pausas.flatMap(({ inicio, duracao }) => {
    const janela = { de: inicio / fps, ate: (inicio + duracao) / fps };
    const musica = calcularVolumeDaJanela(leituras, janela);
    if (musica === null) return [];
    const db = Math.min(GANHO_MAXIMO_DB, voz - MUSICA_ABAIXO_DA_VOZ_NA_PAUSA_DB - musica);
    return [{ rampa: montarRampa(janela), ganho: (10 ** (db / 20)).toFixed(4) }];
  });
  if (!trechos.length) return null;
  return {
    naFala: emVolume(`1-${trechos.map((t) => t.rampa).join('-')}`),
    // Subida quase em dB, que chega a zero sem corte: em linha reta, daria um degrau, porque o ouvido mede em dB.
    naPausa: emVolume(trechos.map((t) => `${t.ganho}*(pow(8,${t.rampa})-1)/7`).join('+')),
  };
}

/** A música abaixa na fala; nas pausas, entra a cópia sem redução. Devolve o nó da música. */
export function abaixarNaFala(grafo: GrafoDeAudio, musica: string, reducao: string, reforco: Reforco | null): string {
  if (!reforco) {
    grafo.filtros.push(`${musica}[sc_mus]${reducao}[bg_duck]`);
    return '[bg_duck]';
  }
  // A redução começa antes de a fala voltar: sem isso, a música cai de uma vez no fim da pausa.
  const antes = Math.round(ANTECIPACAO_DA_REDUCAO_S * SR_FINAL);
  grafo.filtros.push(
    `[sc_mus]asplit=2[sc_agora][sc_depois]`,
    `[sc_depois]atrim=start_sample=${antes},asetpts=PTS-STARTPTS[sc_adiante]`,
    '[sc_agora][sc_adiante]amix=inputs=2:normalize=0:duration=first[sc_cedo]',
    `${musica}asplit=2[mus_fala][mus_pausa]`,
    `[mus_fala][sc_cedo]${reducao},${reforco.naFala}[bg_fala]`,
    `[mus_pausa]${reforco.naPausa}[bg_pausa]`,
    '[bg_fala][bg_pausa]amix=inputs=2:normalize=0:duration=longest[bg_duck]',
  );
  return '[bg_duck]';
}
