// T49 comp. 7: o golpe (quebra e chão que cai) com a palavra tarde demais começa 1,5 s antes do fim. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { temposDoQuadro } from '../perfis/ensaio_vivo/tempos.ts';

const [FPS, DURACAO] = [30, 180];
const ULTIMO_COMECO = DURACAO - 1.5 * FPS;
const palavras = (quadro: number) => [{ texto: 'O', inicio: 0, fim: 10 }, { texto: 'muro', inicio: quadro, fim: quadro + 2 }];
const golpe = (efeito: string, quadro: number) =>
  temposDoQuadro({ efeito, quando_efeito: 'muro' }, palavras(quadro), { duracao: DURACAO, fps: FPS });

for (const efeito of ['quebra', 'chao_cai']) {
  test(`T49 comp. 7: ${efeito} com a palavra tarde comeca 1,5 s antes do fim e acaba 0,5 s antes dele`, () => {
    for (const quadro of [ULTIMO_COMECO + 1, DURACAO - 2]) {
      const t = golpe(efeito, quadro);

      assert.deepEqual([t.efeito, t.fimDoEfeito], [ULTIMO_COMECO, DURACAO - 0.5 * FPS], `palavra no quadro ${quadro}`);
    }
  });

  test(`T49 comp. 7: ${efeito} com a palavra a tempo comeca na palavra`, () => {
    for (const quadro of [40, ULTIMO_COMECO]) assert.equal(golpe(efeito, quadro).efeito, quadro);
  });
}
