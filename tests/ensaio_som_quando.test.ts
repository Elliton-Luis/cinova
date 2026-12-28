// T24 comp. 7 e 8: o som do roteiro preso à palavra da fala.
import { FPS, ensaio, ordenar, sonsDe, textoDoRoteiro, type Cena } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

const FALAS: [string, number][] = [['A', 0.5], ['ciência', 2], ['muda', 3], ['a', 4], ['ciência.', 5]];
const cena = (som: string, falas = FALAS): Cena => ({ sons: [som], falas });
const SONS = ['carimbo_borracha'];
const avisos = (c: Cena) =>
  validarRoteiroContraPerfil(interpretarRoteiro(textoDoRoteiro([c])), ensaio(), 'externo', SONS);

test('T24 comp. 7: o som toca quando a palavra e dita, e #2 usa a segunda vez', async (t) => {
  const casos: [string, number][] = [
    ['carimbo_borracha quando="ciência"', 2], ['carimbo_borracha quando="ciência#2"', 5],
    ['carimbo_borracha quando="CIENCIA"', 2], ['carimbo_borracha quando="muda" v0.3', 3],
    ['carimbo_borracha v0.3 quando="muda"', 3],
  ];
  for (const [som, segundo] of casos) {
    await t.test(som, () => assert.deepEqual(sonsDe([cena(som)]), [['carimbo_borracha', segundo * FPS]]));
  }
});

test('T24 comp. 7: a palavra conta na fala da propria cena, desde o comeco dela', () => {
  const primeira: Cena = { segundos: 6, falas: [['ciência', 1]] };

  assert.deepEqual(sonsDe([primeira, cena('carimbo_borracha quando="ciência"')]), [['carimbo_borracha', 8 * FPS]]);
});

test('T24 comp. 7: o volume e a duracao do roteiro continuam valendo com quando', () => {
  const [som] = interpretarRoteiro(textoDoRoteiro([cena('carimbo_borracha quando="muda" v0.3 d1')])).cenas[0].sons;

  assert.deepEqual([som.volume, som.duracao], [0.3, 1]);
});

test('T24 comp. 7, Cuidados: com fala por clipes o som tambem toca na palavra', () => {
  const roteiro = interpretarRoteiro(textoDoRoteiro([cena('carimbo_borracha quando="muda"')]));
  const palavras = FALAS.map(([, s]): [number, number] => [s, s + 0.2]);
  const audio = { modo: 'tts' as const, clipes: { c0_0: { arquivoRelInterm: 'f.wav', arquivoAbsoluto: 'f.wav', duracao: 6, palavras } } };

  const tl = montarTimelineProjeto(roteiro, ensaio(), audio, (n) => n);

  assert.deepEqual(ordenar(tl), [['carimbo_borracha', tl.falas[0].inicio + 3 * FPS]]);
});

test('T24 comp. 8: palavra que a fala nao tem gera aviso no validar e o som toca no comeco da cena', async (t) => {
  const casos: [string, Cena][] = [
    ['palavra ausente', cena('carimbo_borracha quando="filosofia"')],
    ['segunda vez que nao existe', cena('carimbo_borracha quando="muda#2"')],
    ['cena sem fala', cena('carimbo_borracha quando="filosofia"', [])],
  ];
  for (const [nome, c] of casos) {
    await t.test(nome, () => {
      const r = avisos(c);

      assert.equal(r.avisos.filter((a) => /filosofia|muda/i.test(a)).length, 1, r.avisos.join('\n'));
      assert.deepEqual(r.erros, []);
      assert.deepEqual(sonsDe([{ segundos: 3 }, c]), [['carimbo_borracha', 3 * FPS]]);
    });
  }
});

test('T24 comp. 8: palavra dita nao gera aviso', () => {
  const r = avisos(cena('carimbo_borracha quando="ciência#2"'));

  assert.deepEqual(r.avisos.filter((a) => /ci[eê]ncia/i.test(a)), []);
});

test('T24 comp. 7: o som em segundos continua como antes', () => {
  assert.deepEqual(sonsDe([cena('carimbo_borracha 1.5')]), [['carimbo_borracha', 36]]);
});

test('T24 comp. 7: ~ so com o volume, sem segundos, guarda o volume e toca no comeco da cena', () => {
  const [som] = interpretarRoteiro(textoDoRoteiro([cena('impacto v0.37')])).cenas[0].sons;

  assert.equal(som.volume, 0.37);
  assert.deepEqual(sonsDe([{ segundos: 3 }, cena('impacto v0.37')]), [['impacto', 3 * FPS]]);
});
