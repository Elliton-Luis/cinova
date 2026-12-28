// T12 comp. 12: o movimento da obra muda de uma cena para a seguinte, e movimento=nenhum a para.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { prepararAuditoria, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';

prepararAuditoria();

/** Pontos diferentes entre dois quadros, sem os 5 % do alto, onde fica a linha de progresso. */
function diferentes(a: Tela, b: Tela): number {
  let total = 0;
  for (let i = Math.ceil(a.altura * 0.05) * a.largura * 3; i < a.rgb.length; i += 3) {
    if ([0, 1, 2].some((k) => Math.abs(a.rgb[i + k] - b.rgb[i + k]) > 40)) total++;
  }
  return total;
}

const obras = (tipo: string, extra: string): TimelineProjeto => roteiroEmTela(
  ['a', 'b', 'c'].map((id) => `== ${id} ${tipo} | 4s | titulo="Obra" imagem="quadrantes.png" ${extra}`).join('\n'),
);
const noTempo = (tl: TimelineProjeto, cena: number, quadro: number) => tela(tl, tl.cenas[cena].inicio + quadro);

test('T12 comp. 12: duas cenas seguidas nunca tem o mesmo movimento', async (t) => {
  for (const [nome, tipo, extra] of [['cheia', 'ensaio_imagem', 'modo=cheia'], ['moldura', 'ensaio_imagem_texto', '']]) {
    await t.test(nome, async () => {
      const tl = obras(tipo, extra);
      const vistas = [await noTempo(tl, 0, 72), await noTempo(tl, 1, 72), await noTempo(tl, 2, 72)];

      assert.ok(diferentes(vistas[0], vistas[1]) > 40, 'a e b com o mesmo movimento');
      assert.ok(diferentes(vistas[1], vistas[2]) > 40, 'b e c com o mesmo movimento');
    });
  }
});

test('T12 comp. 12: movimento=nenhum para a obra', async (t) => {
  for (const [nome, tipo, extra] of [['cheia', 'ensaio_imagem', 'modo=cheia'], ['moldura', 'ensaio_imagem_texto', '']]) {
    await t.test(nome, async () => {
      const tl = obras(tipo, `${extra} movimento=nenhum`);
      for (const cena of [0, 1]) {
        assert.ok(diferentes(await noTempo(tl, cena, 36), await noTempo(tl, cena, 84)) < 10, `cena ${cena} se mexe`);
      }
    });
  }
});
