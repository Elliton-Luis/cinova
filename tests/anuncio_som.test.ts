// T42 comp. 5: foley no tempo das cenas e volume final. O Remotion é um dublê; o FFmpeg mixa de verdade.
import { orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ANUNCIOS, FORMATOS, lerAnuncio, linhaDoAnuncio, PASTA, volumeDe } from './anuncio_som_de_teste.ts';

// As mensagens chegam uma a uma: pelo menos dois sons na cena.
const SONS_MINIMOS: Record<string, number> = {
  venda_gancho: 1, venda_conversa: 2, venda_oferta: 1,
};

for (const nome of ANUNCIOS) {
  for (const [sufixo] of FORMATOS) {
    test(`T42 comp. 5: ${nome}_${sufixo} tem foley dentro de cada cena de acao`, () => {
      const tl = linhaDoAnuncio(lerAnuncio(nome, sufixo));

      for (const cena of tl.cenas.filter((c) => c.tipo in SONS_MINIMOS)) {
        const sons = tl.sons.filter((s) => s.inicio >= cena.inicio && s.inicio < cena.inicio + cena.duracao);
        assert.ok(sons.length >= SONS_MINIMOS[cena.tipo], `${cena.id} (${cena.tipo}): ${sons.length} sons`);
      }
    });
  }
}

for (const nome of ANUNCIOS) {
  test(`T42 comp. 5: o audio de ${nome} fica entre -20 e -14 LUFS, com True Peak ate -1 dBTP`, async () => {
    const texto = lerAnuncio(nome, '9x16');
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
