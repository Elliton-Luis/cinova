// T12 comp. 11: a medida da troca de cena sem textos misturados.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';

/** Texto de fato na tela: dentro do quadro. */
const naTela = (t: Tela): string => junto({
  ...t,
  textos: t.textos.filter((x) => x.caixas.some(
    (c) => c.x < t.largura * 4 && c.x + c.l > 0 && c.y < t.altura * 4 && c.y + c.a > 0,
  )),
});

export function testarTroca(entradas: string[]): void {
  test('T12 comp. 11: o texto que sai some antes de o texto que entra aparecer', async (t) => {
    for (const entrada of entradas) {
      await t.test(entrada || 'padrão', async () => {
        const tl = roteiroEmTela(
          '== a ensaio_frase | 4s | chapeu="Alfa" texto="Alfa alfa alfa"\n'
          + `== b ensaio_imagem_texto | 4s | chapeu="Bravo" titulo="Bravo bravo" imagem="claro.png" ${entrada}`,
        );
        const troca = tl.cenas[1].inicio;
        const vistos = { a: 0, b: 0 };
        // A troca dura meio segundo: de 4 em 4 quadros há 2 amostras dentro dela e a folga dos lados.
        for (let f = troca - 12; f <= troca + 20; f += 4) {
          const texto = naTela(await tela(tl, f));
          const [a, b] = [texto.includes('alfa'), texto.includes('bravo')];
          assert.ok(!(a && b), `textos de duas cenas no quadro ${f} (troca em ${troca}): ${texto}`);
          vistos.a += Number(a);
          vistos.b += Number(b);
        }
        assert.ok(vistos.a > 0 && vistos.b > 0, JSON.stringify(vistos));
      });
    }
  });
}
