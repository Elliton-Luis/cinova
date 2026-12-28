// T12, rodada 2, itens 1, 2 e 6: fim da frase, tempo do corte e fonte da legenda. Sem render.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { gerarLegendasAss } from '../engine/audio/legendas_ass.ts';
import { gerarAssEmFrases, gerarSrt } from '../engine/audio/legendas_em_frases.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { gerarCamadasAss } from '../engine/render/camadas_ass.ts';
import { escreverSrtAoLado } from '../engine/render/sobreposicoes.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

const FPS = 24;
const PERFIS_SEM_FRASES = ['documentario_escuro', 'minimalista_dados', 'arquivo_historico'];

/** Uma fala: cada palavra dura `passo` quadros; `inicios` troca o começo de cada uma. */
function fala(id: string, inicio: number, texto: string, inicios?: number[], passo = 10): FalaTimeline {
  const palavras = texto.split(' ').map((_, i) => {
    const de = inicios?.[i] ?? i * passo;
    return [de, de + passo] as [number, number];
  });
  return { id, arquivo: 'voz.wav', quem: 'narrador', inicio, texto, palavras, duracao: palavras[palavras.length - 1][1] };
}

const linha = (falas: FalaTimeline[], perfil = 'ensaio_escuro'): TimelineProjeto => ({
  formato: { proporcao: '16:9', largura: 1920, altura: 1080, fps: FPS }, legenda: carregarPerfil(perfil).legenda,
  falas, cenas: [], legendas: true,
} as unknown as TimelineProjeto);

const emSegundos = (s: string) => s.replace(',', '.').split(':').reduce((t, p) => t * 60 + Number(p), 0);

type Bloco = { inicio: number; texto: string };
const lerBlocosSrt = (arquivo: string): Bloco[] => readFileSync(arquivo, 'utf-8').trim().split(/\n{2,}/).map((b) => {
  const [, tempos, ...linhas] = b.split('\n');
  return { inicio: emSegundos(tempos.split(' --> ')[0]), texto: linhas.join(' ') };
});
const lerBlocosAss = (arquivo: string): Bloco[] => readFileSync(arquivo, 'utf-8').split('\n')
  .filter((l) => l.startsWith('Dialogue:'))
  .map((l) => ({
    inicio: emSegundos(l.split(',')[1]),
    texto: l.split(',').slice(9).join(',').replace(/\{[^}]*\}/g, '').replace(/\\N/g, ' '),
  }));

/** O .srt e a legenda gravada do ensaio, com o mesmo par de falas. */
function blocosDoEnsaio(falas: FalaTimeline[]): [string, Bloco[]][] {
  const [srt, ass] = ['b.srt', 'b.ass'].map((n) => path.join(PASTA_DADOS_TESTE, n));
  gerarSrt(linha(falas), srt);
  gerarAssEmFrases(linha(falas), ass, 1920, 1080);
  return [['.srt', lerBlocosSrt(srt)], ['gravada', lerBlocosAss(ass)]];
}

const [MEDO, PERGUNTA] = ['o medo governa', 'Ninguém pergunta por quê.'];

test('T12 r2 item 1: o fim da fala acaba a frase, mesmo sem pontuacao', async (t) => {
  const casos: [string, FalaTimeline[]][] = [
    ['cenas diferentes, fala no quadro 288', [fala('c0', 0, MEDO), fala('c1', 288, PERGUNTA)]],
    ['cenas diferentes, sem pausa', [fala('c0', 0, MEDO), fala('c1', 30, PERGUNTA)]],
    ['duas falas da mesma cena', [fala('c0_0', 0, MEDO), fala('c0_1', 30, PERGUNTA)]],
  ];
  for (const [nome, falas] of casos) {
    await t.test(nome, () => {
      for (const [onde, blocos] of blocosDoEnsaio(falas)) {
        assert.deepEqual(blocos.map((b) => b.texto), [MEDO, PERGUNTA], onde);
        assert.ok(Math.abs(blocos[1].inicio - falas[1].inicio / FPS) <= 0.05, `${onde}: antes da voz`);
      }
    });
  }
});

test('T12 r2 item 1: uma pausa longa dentro da fala acaba a frase', () => {
  const falas = [fala('c0', 48, `${MEDO} ninguém responde`, [0, 10, 20, 100, 110])];
  for (const [onde, blocos] of blocosDoEnsaio(falas)) {
    assert.deepEqual(blocos.map((b) => b.texto), [MEDO, 'ninguém responde'], onde);
    assert.ok(blocos[0].inicio >= 2 - 0.05 && blocos[1].inicio >= (48 + 100) / FPS - 0.05, `${onde}: antes da voz`);
  }
});

test('T12 r2 item 1: nos outros perfis, a legenda e o .srt tambem nao misturam duas falas', async (t) => {
  for (const perfil of PERFIS_SEM_FRASES) {
    await t.test(perfil, () => {
      const tl = linha([fala('c0', 0, MEDO), fala('c1', 288, PERGUNTA)], perfil);
      const [mp4, ass] = [`${perfil}.mp4`, `${perfil}.ass`].map((n) => path.join(PASTA_DADOS_TESTE, n));
      escreverSrtAoLado(tl, mp4);
      gerarLegendasAss(tl, ass, 1920, 1080);
      for (const blocos of [lerBlocosSrt(mp4.replace('.mp4', '.srt')), lerBlocosAss(ass)]) {
        for (const b of blocos) {
          const segunda = /Ninguém|pergunta|quê/i.test(b.texto);
          assert.ok(!(segunda && /medo|governa/i.test(b.texto)), `mistura: ${b.texto}`);
          assert.ok(!segunda || b.inicio >= 12 - 0.05, `"${b.texto}" aos ${b.inicio} s, antes da voz`);
        }
      }
    });
  }
});

// Num processo à parte: o corte é síncrono, e só assim o teste o interrompe.
const CORTE = `
const { montarTrechosDeLegenda } = await import(process.env.T_MODULO);
const palavras = Array.from({ length: 400 }, (_, i) => 'palavra' + i);
const fala = { id: 'c0', inicio: 0, duracao: 4000, texto: palavras.join(' '), palavras: palavras.map((_, i) => [i * 10, i * 10 + 9]) };
const de = performance.now();
const trechos = montarTrechosDeLegenda([fala], 24, 52);
console.log(JSON.stringify({ ms: performance.now() - de, texto: trechos.flatMap((t) => t.linhas).join(' ') === fala.texto }));
`;

test('T12 r2 item 2: uma fala de 400 palavras sem pontuacao fica pronta em menos de 1 s', () => {
  const modulo = pathToFileURL(path.join(DIR_ENGINE, 'audio/trechos_de_legenda.ts')).href;
  const r = spawnSync(process.execPath, ['--input-type=module', '-e', CORTE], {
    encoding: 'utf-8', timeout: 20_000, env: { ...process.env, T_MODULO: modulo },
  });
  assert.equal(r.status, 0, r.error ? `não terminou em 20 s (${r.error.message})` : r.stderr);
  const { ms, texto } = JSON.parse(r.stdout);

  assert.ok(ms < 1000, `${ms.toFixed(0)} ms`);
  assert.ok(texto, 'palavras perdidas ou trocadas');
});

test('T12 r2 item 6: a fonte da legenda em frases e do nome do canal vem do perfil.json', () => {
  const original = carregarPerfil('ensaio_escuro');
  const perfil = JSON.parse(JSON.stringify(original).replace(/"Inter"/g, '"Oswald"'));
  const roteiro = interpretarRoteiro(
    'titulo: F\nperfil: ensaio_escuro\ncanal: Crivo Racional\n== a ensaio_frase | 3s | texto="Um"\n',
  );
  const tl = montarTimelineProjeto(roteiro, perfil, { modo: 'sem_voz' }, (s) => s);
  const [legenda, camadas] = ['f.ass', 'c.ass'].map((n) => path.join(PASTA_DADOS_TESTE, n));
  gerarAssEmFrases({ ...tl, falas: [fala('a', 0, PERGUNTA)] }, legenda, 1920, 1080);
  gerarCamadasAss(tl, camadas, { largura: 1920, altura: 1080 }, { inicio: 0, duracao: tl.duracao });
  const fontes = (arquivo: string) => [...readFileSync(arquivo, 'utf-8').matchAll(/^Style: (\w+),([^,]+),/gm)];

  for (const [, estilo, fonte] of [...fontes(legenda), ...fontes(camadas)]) {
    if (estilo !== 'Canal') assert.equal(fonte, 'Oswald', `estilo ${estilo}`);
  }
});

test('T12 r2 item 6: a engine nao fixa o nome da fonte', () => {
  const fixam = ['audio/legendas_em_frases.ts', 'render'].flatMap((alvo) => (alvo.endsWith('.ts')
    ? [alvo] : readdirSync(path.join(DIR_ENGINE, alvo)).map((f) => `${alvo}/${f}`)))
    .filter((f) => /Inter-Variable|\bInter,|['"`]Inter['"`]/.test(readFileSync(path.join(DIR_ENGINE, f), 'utf-8')));

  assert.deepEqual(fixam, []);
});
