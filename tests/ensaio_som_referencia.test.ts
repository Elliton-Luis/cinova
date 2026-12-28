// T24 comp. 1 e "Nunca mudar o som dos outros perfis". O esperado foi gravado do código de antes da task.
import { espiao } from './processos_espiados.ts';
import { gravarVoz, pastaNova, tom, FPS } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { mixarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { PerfilVideo, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

/** Cada som: nome, quadro inicial, duração em quadros (vazia: inteiro) e volume. */
const SONS_DE_ANTES: Record<string, string> = {
  arquivo_historico: `papel_deslizando 0  0.18, papel_pousando 50  0.18, papel_pousando 98  0.16, teclado 104 14 0.1,
    papel_deslizando 144  0.22, carimbo_borracha 171  0.32, apito 240  0.6, apito 247 24 0.4`,
  colagem_editorial: `papel_deslizando 1  0.24, papel_pousando 5  0.18, ticker_bolsa 9  0.18, riser_suave 13  0.16,
    cliques_botao 14  0.22, carimbo_borracha 30  0.34, papel_deslizando 48  0.24, papel_pousando 55  0.18,
    regua_mesa 60  0.18, teclado 66 16 0.12, carimbo_borracha 75  0.35, papel_deslizando 96  0.24,
    papel_pousando 104  0.18, papel_pousando 107  0.18, papel_pousando 114  0.18, regua_mesa 122  0.22,
    whoosh_grave 144  0.2, balanca_metal 157  0.24, riser_suave 157  0.16, papel_pousando 177  0.22,
    papel_deslizando 192  0.24, papel_pousando 198  0.18, papel_pousando 204  0.18, papel_pousando 214  0.15,
    carimbo_borracha 213  0.35, sino_fechamento 219  0.24, papel_deslizando 240  0.24, papel_pousando 262  0.17,
    papel_deslizando 262  0.17, papel_pousando 279  0.17, papel_pousando 288  0.17, papel_deslizando 288  0.22,
    papel_pousando 296  0.16, papel_deslizando 336  0.22, papel_pousando 344  0.16, apito 432  0.6,
    apito 439 24 0.4`,
  documentario_escuro: `whoosh_grave 0  0.16, papel_pousando 50  0.16, papel_pousando 101  0.14, apito 192  0.6,
    apito 199 24 0.4`,
  minimalista_dados: 'ticker_bolsa 1  0.16, cliques_botao 51  0.14, apito 144  0.6, apito 151 24 0.4',
};
const faixa = tom('referencia', 600, 0.5, 5);

function preparar(perfil: PerfilVideo) {
  const tipos = [...new Set([...Object.keys(perfil.foley_padrao), 'doc_citacao'])];
  const cenas = tipos.map((tipo, i) => `== c${i} ${tipo} | 2s | texto="Ideia"`);
  // Sons colados: o intervalo mínimo do ensaio não pode valer aqui.
  const texto = ['titulo: R', `perfil: ${perfil.id}`, `fps: ${FPS}`, `musica: arquivo="${faixa}" volume=0.3`,
    ...cenas, '== fim doc_citacao | 2s | texto="Ideia"', '~ apito 0 v0.6', '~ apito 0.3 v0.4 d1', ''].join('\n');
  return interpretarRoteiro(texto);
}

for (const [id, esperados] of Object.entries(SONS_DE_ANTES)) {
  test(`T24 Nunca: os sons e os volumes do perfil ${id} continuam os de antes`, () => {
    const perfil = carregarPerfil(id);

    const { sons } = montarTimelineProjeto(preparar(perfil), perfil, { modo: 'sem_voz' }, (nome) => nome);

    assert.equal((perfil as unknown as { mixagem?: unknown }).mixagem, undefined);
    assert.deepEqual(
      sons.map((s) => [s.arquivo, s.inicio, s.duracao ?? '', s.volume].join(' ')),
      esperados.split(',').map((s) => s.trim()),
    );
  });
}

const PREPARO = 'aresample=48000,aformat=channel_layouts=stereo';
const EFEITO_1 = `${PREPARO},volume=0.900,adelay=1000|1000`;
const EFEITO_2 = `${PREPARO},atrim=0:1.000,afade=t=out:st=0.500:d=0.5,volume=0.300,adelay=5000|5000`;
const MUSICA = `${PREPARO},atrim=0:8.000,volume=0.300,afade=t=in:d=1.2,afade=t=out:st=5.800:d=2.2[mus]`;
const SAIDA = 'amix=inputs=3:normalize=0:duration=longest,apad,atrim=end_sample=384000,alimiter=limit=0.84:latency=1[saida]';

const GRAFO_SEM_VOZ = [`[0:a]${EFEITO_1}[s0]`, `[1:a]${EFEITO_2}[s1]`, `[2:a]${MUSICA}`, `[s0][s1][mus]${SAIDA}`];
const GRAFO_COM_VOZ = [
  `[0:a]${PREPARO},apad,atrim=0:8.000[voz_unica]`, `[1:a]${EFEITO_1}[s1]`, `[2:a]${EFEITO_2}[s2]`, `[3:a]${MUSICA}`,
  '[voz_unica]apad,atrim=0:8.000[voz]', '[voz]asplit=3[voz0][sc_mus][sc_fx]',
  '[mus][sc_mus]sidechaincompress=threshold=0.015:ratio=10:attack=20:release=500:makeup=1[bg_duck]',
  '[s1][s2]amix=inputs=2:normalize=0:duration=longest[fx_raw]',
  '[fx_raw][sc_fx]sidechaincompress=threshold=0.04:ratio=3:attack=15:release=280:makeup=1[fx_duck]',
  `[voz0][bg_duck][fx_duck]${SAIDA}`,
];

/** As cadeias do grafo em ordem alfabética. Soma em duas etapas (sem normalizar) vale como uma só. */
function cadeias(grafo: string): string[] {
  const lista = grafo.split(';');
  const parcial = lista.find((c) => c.endsWith('[fx_raw]') && lista.some((o) => o.startsWith('[fx_raw][mus]amix')));
  if (!parcial) return lista.sort();
  const entradas = parcial.slice(0, parcial.indexOf('amix'));
  return lista
    .filter((c) => c !== parcial)
    .map((c) => c.replace('[fx_raw][mus]amix=inputs=2', `${entradas}[mus]amix=inputs=3`))
    .sort();
}

async function grafoDaMixagem(perfil: PerfilVideo, comVoz: boolean): Promise<string[]> {
  const pasta = pastaNova();
  const roteiro = preparar(carregarPerfil('documentario_escuro'));
  const apito = path.join(pasta, 'originais', 'apito.wav');
  ffmpeg(['-f', 'lavfi', '-i', "aevalsrc='0.9*sin(2*PI*2000*t)':s=48000:d=1.5", '-ac', '2', apito]);
  const timeline: TimelineProjeto = montarTimelineProjeto(roteiro, perfil, { modo: 'sem_voz' }, () => apito);
  timeline.duracao = 8 * FPS;
  timeline.sons = [{ arquivo: apito, inicio: FPS, volume: 0.9 }, { arquivo: apito, inicio: 5 * FPS, volume: 0.3, duracao: FPS }];
  if (comVoz) {
    timeline.audio_unico = path.join(pasta, 'originais', 'voz.wav');
    gravarVoz(timeline.audio_unico, [[1, 3], [5, 7]], 8);
    timeline.falas = [{ id: 'f', arquivo: timeline.audio_unico, quem: 'narrador', texto: 'fala', inicio: FPS, duracao: 6 * FPS }];
  }
  espiao.abertos.length = 0;
  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, path.join(pasta, 'agora.wav'));
  const { args } = espiao.abertos.find((p) => p.args.includes('-filter_complex'))!;
  return cadeias(args[args.indexOf('-filter_complex') + 1]);
}

test('T24 comp. 1: sem o bloco mixagem o grafo de filtros e o de antes, sem voz', async () => {
  assert.deepEqual(await grafoDaMixagem(carregarPerfil('documentario_escuro'), false), [...GRAFO_SEM_VOZ].sort());
});

test('T24 comp. 1: sem o bloco mixagem o grafo de filtros e o de antes, com voz', async () => {
  assert.deepEqual(await grafoDaMixagem(carregarPerfil('minimalista_dados'), true), [...GRAFO_COM_VOZ].sort());
});
