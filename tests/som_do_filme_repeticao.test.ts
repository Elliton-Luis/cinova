// T35 precisões: janelas próximas viram uma, o som curto repete e as gravações não têm buraco na emenda.
import { AUDIVEL, DO_FILME, HZ, TRECHO, cena, db, mixar, pico, type Mixado, type SomDoFilme } from './som_do_filme_de_teste.ts';
import { PASTA_DADOS_TESTE, FPS, amostras, ffmpeg } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { before, describe, test } from 'node:test';

// Todo som de mentira é mais curto que a janela em que toca.
before(() => {
  for (const som of Object.keys(DO_FILME) as SomDoFilme[]) {
    ffmpeg(['-f', 'lavfi', '-i', `aevalsrc='0.2*sin(2*PI*${HZ[som]}*t)':s=48000:d=0.5`, '-ac', '2',
      path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${DO_FILME[som]}.wav`)]);
  }
});

const rodando = (m: Mixado) => (m.timeline.sons_do_filme ?? [])
  .filter((j) => j.arquivo.endsWith('projetor_rodando.wav')).map((j) => [j.inicio, j.duracao]);

const chiado = (m: Mixado) => (m.timeline.sons_do_filme ?? [])
  .filter((j) => j.arquivo.endsWith('chiado_de_filme.wav')).map((j) => [j.inicio, j.duracao]);

// Pela T38, janelas próximas só acontecem em vídeo curto: o chiado do começo e o do fim, de 72 quadros cada.
describe('T35 precisao: a distancia entre duas janelas do mesmo som', () => {
  // 0,6 s são 14,4 quadros.
  const CASOS: [string, number, [number, number][]][] = [
    ['encostadas viram uma', 144, [[0, 144]]],
    ['a 14 quadros (menos de 0,6 s) viram uma', 158, [[0, 158]]],
    ['a 15 quadros (mais de 0,6 s) continuam duas', 159, [[0, 72], [87, 72]]],
  ];
  for (const [nome, quadros, esperado] of CASOS) {
    test(`T35 precisao: janelas ${nome}`, async () => {
      const m = await mixar([cena('c0', quadros / FPS)]);

      assert.deepEqual(chiado(m), esperado);
    });
  }
});

/** Sem buraco: toda janela de 50 ms do trecho tem o som. */
function semBuraco(m: Mixado, som: SomDoFilme, de: number, ate: number): void {
  for (let t = de; t + 0.05 <= ate; t += 0.05) {
    assert.ok(db(m, som, t, t + 0.05) > AUDIVEL, `${som} mudo em ${t.toFixed(2)} s`);
  }
}

test('T35 precisao: um som mais curto que a janela repete ate o fim dela, sem buraco', async () => {
  const m = await mixar(TRECHO);

  semBuraco(m, 'chiado', 0.2, 2.2);
  semBuraco(m, 'rodando', 60.2, 60.8);
  semBuraco(m, 'rodando', 117.2, 119.2);
  semBuraco(m, 'chiado', 117.2, 119.2);
  assert.ok(pico(m, 'rodando', 61.55, 117) < -85, 'a repetição não passa da janela');
});

describe('T35 precisao: as gravacoes do repositorio repetem sem silencio na emenda', () => {
  const nivelDe = (x: Float32Array, i: number, n: number): number =>
    10 * Math.log10(x.subarray(i, i + n).reduce((soma, v) => soma + v * v, 0) / n + 1e-20);
  const JANELA = 144; // 3 ms: um silêncio de poucos milissegundos enche uma janela inteira

  /** Quanto a janela mais fraca perto da emenda fica acima (ou abaixo) da mediana do arquivo, em dB. */
  function folgaNaEmenda(x: Float32Array): number {
    const niveis = Array.from({ length: Math.floor(x.length / JANELA) }, (_, i) => nivelDe(x, i * JANELA, JANELA));
    const mediano = niveis.sort((a, b) => a - b)[Math.floor(niveis.length / 2)];
    const duas = new Float32Array([...x, ...x]);
    let menor = Infinity;
    for (let i = x.length - 4800; i + JANELA <= x.length + 4800; i += 24) menor = Math.min(menor, nivelDe(duas, i, JANELA));
    return menor - mediano;
  }
  const ler = (nome: string) => amostras(path.resolve(import.meta.dirname, '../assets/sons', `${nome}.wav`));

  for (const nome of [DO_FILME.rodando, DO_FILME.chiado]) {
    test(`T35 precisao: ${nome} repetido nao tem trecho mudo na emenda`, () => {
      const folga = folgaNaEmenda(ler(nome));

      assert.ok(folga > -20, `a emenda cai ${folga} dB abaixo da mediana`);
    });

    test(`T35 precisao: a prova da emenda reprova ${nome} com 11,7 ms de silencio no fim`, () => {
      const comSilencio = new Float32Array([...ler(nome), ...new Float32Array(562)]);

      assert.ok(folgaNaEmenda(comSilencio) < -20);
    });
  }
});
