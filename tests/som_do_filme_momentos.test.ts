// T35 comp. 2, 3 e 4 e "Nunca antes da imagem": o que se ouve em cada segundo do WAV mixado.
import {
  AUDIVEL, MUDO, TRECHO, cena, db, gravarSonsDeMentira, mixar, pico, roteiroDe, type Mixado, type SomDoFilme,
} from './som_do_filme_de_teste.ts';
import { PASTA_DADOS_TESTE, FPS, amostras, gravarVoz, pastaNova } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { mixarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { listarQuadrosDeTroca } from '../engine/roteiro/filme_antigo.ts';

let trecho: Mixado;
before(async () => {
  gravarSonsDeMentira();
  trecho = await mixar(TRECHO);
});

const toca = (som: SomDoFilme, de: number, ate: number) =>
  assert.ok(db(trecho, som, de, ate) > AUDIVEL, `${som} não toca de ${de} a ${ate}: ${db(trecho, som, de, ate)} dB`);
const calado = (som: SomDoFilme, de: number, ate: number) =>
  assert.ok(pico(trecho, som, de, ate) < MUDO, `${som} toca entre ${de} e ${ate}: ${pico(trecho, som, de, ate)} dB`);

describe('T35 comp. 2 e 3: os três momentos', () => {
  test('T35 comp. 2: o comeco tem projetor_ligando e chiado, acabam ate 3 s e sem projetor_rodando', () => {
    toca('ligando', 0.5, 1);
    toca('chiado', 0.5, 1);
    calado('rodando', 0, 3);
    calado('ligando', 3.05, 60);
    calado('chiado', 3.05, 60);
  });

  test('T35 comp. 2: a troca tem so projetor_rodando, por 1,5 s, e nunca antes da imagem', () => {
    calado('rodando', 3, 60);
    toca('rodando', 60.2, 60.7);
    toca('rodando', 61.2, 61.35);
    calado('rodando', 61.55, 117);
    calado('ligando', 60, 61.5);
    calado('chiado', 60, 61.5);
  });

  test('T35 comp. 2 e 3: o fim tem projetor_rodando e chiado nos ultimos 3 s', () => {
    calado('rodando', 61.55, 117);
    calado('chiado', 3.05, 117);
    toca('rodando', 117.5, 118.5);
    toca('chiado', 117.5, 118.5);
    calado('ligando', 117, 120);
  });
});

test('T35 precisao: timeline.sons_do_filme traz as janelas em quadros, fora de timeline.sons', () => {
  const janelas = trecho.timeline.sons_do_filme ?? [];
  const resumo = janelas.map((j) => `${path.basename(j.arquivo, '.wav')}@${j.inicio}`).sort();

  assert.deepEqual(resumo, [
    'chiado_de_filme@0', 'chiado_de_filme@2808', 'projetor_ligando@0', 'projetor_rodando@1440', 'projetor_rodando@2808',
  ]);
  for (const j of janelas) {
    assert.ok(j.duracao > 0 && j.duracao <= 72, `duracao ${j.duracao}`);
    assert.ok(j.entrada >= 3 && j.entrada <= 5, `entrada ${j.entrada}`);
    assert.ok(j.saida >= 14, `saida ${j.saida}`);
    assert.ok(j.volume > 0, `volume ${j.volume}`);
  }
  assert.equal(janelas.find((j) => j.inicio === 1440)!.duracao, 36);
  assert.deepEqual(trecho.timeline.sons, []);
});

/** Fim do trecho audível que começa em `de`, com passo de 10 ms. */
function fimDoSom(som: SomDoFilme, de: number, limite: number): number {
  let fim = de;
  for (let t = de; t + 0.01 <= limite; t += 0.01) if (db(trecho, som, t, t + 0.01) > AUDIVEL) fim = t + 0.01;
  return fim;
}

describe('T35 comp. 4: entra e sai aos poucos', () => {
  const ENTRADAS: [SomDoFilme, number][] = [['ligando', 0], ['chiado', 0], ['rodando', 60], ['rodando', 117], ['chiado', 117]];
  for (const [som, t] of ENTRADAS) {
    test(`T35 comp. 4: ${som} entra aos poucos no segundo ${t}`, () => {
      const [comeco, depois] = [db(trecho, som, t, t + 0.03), db(trecho, som, t + 0.2, t + 0.23)];

      assert.ok(depois > AUDIVEL, `${depois} dB`);
      assert.ok(comeco < depois - 6, `começo ${comeco} dB, depois ${depois} dB`);
    });
  }

  const SAIDAS: [SomDoFilme, number, number][] = [
    ['ligando', 0, 3.2], ['chiado', 0, 3.2], ['rodando', 60, 61.7], ['rodando', 117, 120], ['chiado', 117, 120],
  ];
  for (const [som, inicio, limite] of SAIDAS) {
    test(`T35 comp. 4: ${som} que comeca em ${inicio} s sai aos poucos`, () => {
      const fim = fimDoSom(som, inicio, limite);
      // 0,3 s antes do fim, uma saída de 0,6 s ou mais já baixou o volume.
      const cheio = pico(trecho, som, inicio + 0.2, fim - 0.6);
      const saindo = db(trecho, som, fim - 0.32, fim - 0.28);
      const ultimo = db(trecho, som, fim - 0.04, fim);

      assert.ok(saindo < cheio - 3, `cheio ${cheio} dB, a 0,3 s do fim ${saindo} dB (fim ${fim} s)`);
      assert.ok(ultimo < cheio - 12, `cheio ${cheio} dB, no fim ${ultimo} dB`);
    });
  }
});

test('T35 comp. 2 e T38 comp. 2: cada filme=troca com som tem o seu projetor_rodando', async () => {
  const m = await mixar([cena('c0', 60), cena('c1', 60, 'filme=troca'), cena('c2', 60, 'filme=troca')]);

  assert.ok(db(m, 'rodando', 60.2, 60.7) > AUDIVEL);
  assert.ok(db(m, 'rodando', 120.2, 120.7) > AUDIVEL);
  assert.ok(pico(m, 'rodando', 61.55, 120) < MUDO);
  assert.ok(pico(m, 'rodando', 121.55, 177) < MUDO);
});

test('T35 comp. 3: sem filme=troca o meio do video nao tem som do filme', async () => {
  const m = await mixar([cena('c0', 8), cena('c1', 12)]);

  for (const som of ['ligando', 'rodando', 'chiado'] as const) {
    assert.ok(pico(m, som, 3.05, 17) < MUDO, `${som}: ${pico(m, som, 3.05, 17)} dB`);
  }
});

test('T35 Nunca: com a cena anterior segurada na tela, o som da troca espera a imagem nova', async () => {
  const pasta = pastaNova();
  const voz = path.join(pasta, 'originais', 'voz.wav');
  gravarVoz(voz, [[1, 3]], 130);
  const roteiro = roteiroDe([`${cena('c0', 60)}\nIdeia`, `${cena('c1', 70, 'quando_texto="Ideia" filme=troca')}\nIdeia`]);
  const perfil = carregarPerfil('ensaio_escuro');
  const audio = {
    modo: 'externo' as const, arquivoAbsoluto: voz, duracao_s: 130, metodo: 'teste',
    cenas: [
      { id: 'c0', inicio_s: 0, fim_s: 60, fala_inicio_s: 1, fala_fim_s: 3, palavras: [[1, 1.2] as [number, number]] },
      { id: 'c1', inicio_s: 60, fim_s: 130, fala_inicio_s: 60.75, fala_fim_s: 62, palavras: [[60.75, 61] as [number, number]] },
    ],
  };
  const timeline = montarTimelineProjeto(roteiro, perfil, audio, (n) => path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${n}.wav`));
  const troca = listarQuadrosDeTroca(timeline)[0] / FPS;
  assert.ok(troca > 60.5, `o preparo não segurou a cena anterior: troca em ${troca} s`);
  const wav = path.join(pasta, 'audio_final.wav');

  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);

  const m: Mixado = { wav, x: amostras(wav), timeline };
  assert.ok(pico(m, 'rodando', 55, troca - 0.02) < MUDO, `antes da troca: ${pico(m, 'rodando', 55, troca - 0.02)} dB`);
  assert.ok(db(m, 'rodando', troca + 0.2, troca + 0.7) > AUDIVEL);
});
