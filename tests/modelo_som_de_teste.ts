// T43 a T45: foley dentro das cenas e volume final. O Remotion é um dublê; o FFmpeg mixa de verdade.
import { orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { PASTA, volumeDe } from './anuncio_som_de_teste.ts';
import type { Modelo } from './modelo_de_teste.ts';

export function testarSomDoModelo(modelo: Modelo, tarefa: string): void {
  test(`${tarefa} comp. 7: sem voz, cada cena da demonstracao tem foley dentro dela`, () => {
    const tl = modelo.linha(modelo.lerDemo());

    for (const cena of tl.cenas) {
      const sons = tl.sons.filter((s) => s.inicio >= cena.inicio && s.inicio < cena.inicio + cena.duracao);
      assert.ok(sons.length >= 1, `${cena.id} (${cena.tipo}) sem som`);
    }
  });

  test(`${tarefa} comp. 7: o audio da demonstracao fica entre -20 e -14 LUFS, com True Peak ate -1 dBTP`, async () => {
    const texto = modelo.lerDemo();
    const faixa = interpretarRoteiro(texto).musica?.arquivo;
    if (faixa) {
      mkdirSync(path.dirname(path.join(PASTA.dados, faixa)), { recursive: true });
      copyFileSync(path.join(PASTA.repositorio, faixa), path.join(PASTA.dados, faixa));
    }

    const criado = await orquestrador.criarProjeto({ roteiroTexto: texto, modoVoz: 'sem_voz', autoAvancarPrevia: false });
    const depois = await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
    const { lufs, pico } = volumeDe(path.join(pastaDe(depois), 'audio_final.wav'));

    assert.ok(lufs >= -20 && lufs <= -14, `${lufs} LUFS`);
    assert.ok(pico <= -1, `${pico} dBTP`);
  });
}
