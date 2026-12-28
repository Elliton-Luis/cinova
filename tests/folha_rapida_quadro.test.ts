// T15 comp. 6: o quadro escolhido, conferido com o Remotion de verdade.
import { criarProjeto, gravarRoteiro } from './plano_de_teste.ts';
import { folha } from './folha_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepararQuadrosDaTimeline } from './folha_quadros_de_teste.ts';

test('T15 comp. 6: o quadro e o primeiro em que todos os elementos da cena ja entraram', async () => {
  // Sem voz, os elementos entram espalhados em 60% da cena.
  const projeto = await criarProjeto(gravarRoteiro('tempo', [
    '== abre ensaio_frase | 3s | texto="Ideia"',
    '== alvo ensaio_frase | 6s | texto="Um dois tres quatro cinco seis"',
    '== linha ensaio_linha_tempo | 10s | titulo="Duvida" eventos="1277|Primeiro;1641|Segundo;1748|Terceiro"',
  ]));
  const { quadros } = await folha(projeto, '--cenas=alvo,linha');
  const { timeline } = quadros[0];
  const desenhar = await prepararQuadrosDaTimeline(timeline);

  for (const id of ['alvo', 'linha']) {
    const { inicio, duracao } = timeline.cenas.find((c) => c.id === id)!;
    const { frame } = quadros.find((q) => q.cena === id)!;
    const limite = inicio + Math.round(duracao * 0.6) + 2 * timeline.formato.fps;
    assert.ok(frame <= limite, `${id}: quadro ${frame} tarde demais, limite ${limite}`);
    await desenhar.assertMesmaTela(frame, inicio + duracao - 2);
    await desenhar.assertTelaDiferente(frame, inicio + Math.round(duracao * 0.25));
  }
});
