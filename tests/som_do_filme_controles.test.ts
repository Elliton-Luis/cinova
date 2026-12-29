// T35 comp. 6 a 9, "Nunca" do perfil sem filme_antigo e o vídeo curto e as precisões.
import { AUDIVEL, MUDO, TRECHO, cena, db, gravarSonsDeMentira, mixar, pico, roteiroDe, type Mixado } from './som_do_filme_de_teste.ts';
import { PASTA_DADOS_TESTE, FPS } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { before, describe, test } from 'node:test';
import type { PerfilVideo } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/hash_segmento.ts';

before(gravarSonsDeMentira);

const TODOS = ['ligando', 'rodando', 'chiado'] as const;
const mudo = (m: Mixado, ate = 20) => {
  assert.ok(!('sons_do_filme' in m.timeline), 'sem som do filme, o campo não existe');
  for (const som of TODOS) assert.ok(pico(m, som, 0, ate) < MUDO, `${som}: ${pico(m, som, 0, ate)} dB`);
};

test('T35 comp. 6: com forca 0 nao ha som do filme', async () => {
  mudo(await mixar(TRECHO, ['filme_antigo: 0']));
});

test('T35 comp. 6: a meia forca deixa cada som 6 dB mais baixo', async () => {
  const [cheio, meio] = [await mixar(TRECHO, ['filme_antigo: 1']), await mixar(TRECHO, ['filme_antigo: 0.5'])];

  const PONTOS = [['ligando', 0.5, 1], ['chiado', 0.5, 1], ['rodando', 8.3, 8.7], ['rodando', 17.5, 18.5], ['chiado', 17.5, 18.5]] as const;
  for (const [som, de, ate] of PONTOS) {
    const queda = db(cheio, som, de, ate) - db(meio, som, de, ate);
    assert.ok(Math.abs(queda - 6.02) < 1, `${som} em ${de} s: caiu ${queda} dB`);
  }
});

test('T35 comp. 7: som_do_filme: nao tira o som e o efeito de imagem continua', async () => {
  const m = await mixar(TRECHO, ['som_do_filme: nao']);

  mudo(m);
  assert.equal(m.timeline.filme_antigo, 1);
});

const semFilme = (): PerfilVideo => {
  const { filme_antigo, ...perfil } = carregarPerfil('ensaio_escuro') as PerfilVideo & { filme_antigo?: number };
  return perfil as PerfilVideo;
};

test('T35 Nunca: perfil sem filme_antigo tem o mesmo audio, sem som do filme', async () => {
  const [normal, desligado] = [await mixar(TRECHO, [], semFilme()), await mixar(TRECHO, ['som_do_filme: nao'], semFilme())];

  mudo(normal);
  assert.deepEqual(normal.timeline.sons, []);
  assert.deepEqual(normal.x, desligado.x);
});

describe('T35 comp. 8: o som do filme nao tira nem empurra outro efeito', () => {
  // O sino automático do encerramento cai no mesmo quadro do começo e da troca.
  const CENAS = [
    cena('c0', 8, '', 'ensaio_encerramento'),
    cena('c1', 7, 'filme=troca', 'ensaio_encerramento'),
    cena('c2', 5, '', 'ensaio_encerramento'),
  ];

  test('T35 comp. 8: os sinos tocam nos mesmos quadros e volumes, com e sem o som do filme', async () => {
    const [com, sem] = [await mixar(CENAS), await mixar(CENAS, ['som_do_filme: nao'])];

    const sinos = (m: Mixado) => m.timeline.sons.filter((s) => s.arquivo.endsWith('sino.wav'));
    assert.equal(sinos(sem).length, 3);
    assert.deepEqual(sinos(com), sinos(sem));
    for (const t of [0.2, 8.2, 15.2]) {
      assert.ok(Math.abs(db(com, 'sino', t, t + 0.5) - db(sem, 'sino', t, t + 0.5)) < 0.5, `sino em ${t} s`);
    }
    assert.ok(db(com, 'rodando', 8.2, 8.7) > AUDIVEL);
  });
});

const janelas = (m: Mixado, nome: string) => (m.timeline.sons_do_filme ?? [])
  .filter((j) => j.arquivo.endsWith(`${nome}.wav`)).map((j) => [j.inicio, j.duracao]);

test('T35 precisao: num video de 4 s o comeco e o fim ficam com 2 s cada um', async () => {
  const m = await mixar([cena('c0', 4)]);

  assert.equal(m.x.length, 4 * 48000);
  assert.deepEqual(janelas(m, 'projetor_rodando'), [[2 * FPS, 2 * FPS]]);
  assert.deepEqual(janelas(m, 'chiado_de_filme'), [[0, 4 * FPS]]);
  assert.ok(db(m, 'ligando', 0.5, 0.9) > AUDIVEL);
  assert.ok(db(m, 'chiado', 0.5, 0.9) > AUDIVEL);
  assert.ok(pico(m, 'ligando', 2.05, 4) < MUDO);
  assert.ok(pico(m, 'rodando', 0, 1.95) < MUDO);
  assert.ok(db(m, 'rodando', 2.4, 2.8) > AUDIVEL);
  assert.ok(db(m, 'chiado', 2.4, 2.8) > AUDIVEL);
  assert.ok(db(m, 'rodando', 3.96, 4) < db(m, 'rodando', 2.4, 2.8) - 12, 'some com o vídeo');
});

test('T35 precisao: num video de 6 s o comeco e o fim tem 3 s cada um', async () => {
  const m = await mixar([cena('c0', 6)]);

  assert.deepEqual(janelas(m, 'projetor_rodando'), [[3 * FPS, 3 * FPS]]);
  assert.deepEqual(janelas(m, 'chiado_de_filme'), [[0, 6 * FPS]]);
  assert.ok(pico(m, 'rodando', 0, 2.95) < MUDO);
  assert.ok(pico(m, 'ligando', 3.05, 6) < MUDO);
});

test('T35 precisao: num video de 2 s cada momento tem 1 s', async () => {
  const m = await mixar([cena('c0', 2)]);

  assert.equal(m.x.length, 2 * 48000);
  assert.deepEqual(janelas(m, 'projetor_rodando'), [[FPS, FPS]]);
  assert.ok(pico(m, 'ligando', 1.05, 2) < MUDO);
  assert.ok(pico(m, 'rodando', 0, 0.95) < MUDO);
  assert.ok(db(m, 'rodando', 1.2, 1.35) > AUDIVEL);
});

const JUNTAS: [string, number, [number, number]][] = [
  ['a troca cruza o comeco do fim', 16, [16, 4]],
  ['a troca cai dentro do fim', 18, [17, 3]],
];
for (const [nome, segundo, [inicio, duracao]] of JUNTAS) {
  test(`T35 precisao: quando ${nome}, o projetor_rodando e uma janela so`, async () => {
    const m = await mixar([cena('c0', segundo), cena('c1', 20 - segundo, 'filme=troca')]);

    assert.deepEqual(janelas(m, 'projetor_rodando'), [[inicio * FPS, duracao * FPS]]);
    const degrau = db(m, 'rodando', 18.4, 18.8) - db(m, 'rodando', 17.4, 17.8);
    assert.ok(Math.abs(degrau) < 1, `o volume muda ${degrau} dB onde as janelas se cruzam`);
  });
}

describe('T35 comp. 9: o roteiro pede um som do filme com ~', () => {
  const pedido = (duracao: string) => [`${cena('c0', 20)}\n~ projetor_rodando 6 ${duracao}`];
  const CASOS: [string, string, string[], PerfilVideo | undefined][] = [
    ['d3 e som_do_filme: nao', 'd3', ['som_do_filme: nao'], undefined],
    ['duracao=3 e forca 0', 'duracao=3', ['filme_antigo: 0'], undefined],
    ['d3 num perfil sem filme_antigo', 'd3', [], semFilme()],
  ];
  for (const [nome, duracao, cabecalho, perfil] of CASOS) {
    test(`T35 comp. 9: o som pedido a mao toca com ${nome}`, async () => {
      const m = await mixar(pedido(duracao), cabecalho, perfil);

      assert.ok(!('sons_do_filme' in m.timeline));
      assert.equal(m.timeline.sons.length, 1);
      assert.equal(m.timeline.sons[0].duracao, 3 * FPS);
      assert.ok(db(m, 'rodando', 6.5, 8) > AUDIVEL);
      assert.ok(pico(m, 'rodando', 0, 5.95) < MUDO);
      assert.ok(pico(m, 'rodando', 9.05, 20) < MUDO);
    });
  }

  test('T35 comp. 9: o parser le a duracao de d3 e de duracao=3', () => {
    for (const duracao of ['d3', 'duracao=3']) {
      assert.equal(roteiroDe(pedido(duracao)).cenas[0].sons[0].duracao, 3, duracao);
    }
  });
});

test('T35 precisao: a forca do roteiro liga o som num perfil sem o campo', async () => {
  const m = await mixar(TRECHO, ['filme_antigo: 1'], semFilme());

  assert.ok(db(m, 'ligando', 0.5, 1) > AUDIVEL);
  assert.ok(db(m, 'rodando', 8.2, 8.7) > AUDIVEL);
});

test('T35 precisao: som_do_filme_abaixo_da_voz_db 6 dB maior deixa o som do filme 6 dB mais baixo', async () => {
  const perfil = carregarPerfil('ensaio_escuro') as PerfilVideo & { mixagem: { som_do_filme_abaixo_da_voz_db?: number } };
  assert.equal(perfil.mixagem.som_do_filme_abaixo_da_voz_db, 16);
  const baixo = { ...perfil, mixagem: { ...perfil.mixagem, som_do_filme_abaixo_da_voz_db: 22 } };

  const [normal, menor] = [await mixar(TRECHO, [], perfil), await mixar(TRECHO, [], baixo)];

  const queda = db(normal, 'rodando', 8.3, 8.7) - db(menor, 'rodando', 8.3, 8.7);
  assert.ok(Math.abs(queda - 6) < 1, `caiu ${queda} dB`);
});

test('T35 precisao: mudar o som do filme nao refaz a imagem', async () => {
  const [com, sem] = [await mixar(TRECHO), await mixar(TRECHO, ['som_do_filme: nao'])];
  const hash = (m: Mixado) => m.timeline.cenas.map((c) => hashSegmentoCena(m.timeline, c, 1, 'base', PASTA_DADOS_TESTE));

  assert.ok('sons_do_filme' in com.timeline);
  assert.deepEqual(hash(com), hash(sem));
});
