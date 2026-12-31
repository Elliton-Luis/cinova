// T46 comp. 10: o quadro que a folha rápida escolhe já tem os textos principais de cada cena.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { calcularQuadroCompleto } from '../engine/render/folha_rapida.ts';
import { textosEsperados } from './anuncio_de_teste.ts';
import { MODELO as ANUNCIO } from './anuncio_modelo_de_teste.ts';
import { assertDiferentes, assertIguais, conferirPresentes } from './anuncio_tela_de_teste.ts';
import { MODELO as EXPLICATIVO } from './explicativo_de_teste.ts';
import { textosDoExplicativo } from './explicativo_tela_de_teste.ts';
import { MODELO as LANCAMENTO } from './lancamento_de_teste.ts';
import { textosDoLancamento } from './lancamento_tela_de_teste.ts';
import { MODELO as OBRA } from './obra_de_teste.ts';
import { textosDaObra } from './obra_tela_de_teste.ts';

prepararAuditoria();

for (const [modelo, textos] of [
  [ANUNCIO, textosEsperados], [EXPLICATIVO, textosDoExplicativo], [LANCAMENTO, textosDoLancamento], [OBRA, textosDaObra],
] as const) {
  test(`T46 comp. 10: na folha rapida do ${modelo.perfil}, cada cena sai com os textos`, async (t) => {
    const tl = modelo.mudo(modelo.lerDemo());
    for (const cena of tl.cenas) {
      await t.test(`${cena.id} ${cena.tipo}`, async () => {
        const quadro = await tela(tl, cena.inicio + calcularQuadroCompleto(tl, cena));

        conferirPresentes(quadro.textos.filter((x) => x.opacidade >= 0.9), textos(cena.tipo, cena.params));
      });
    }
  });
}

test('T46 item 16: a folha rapida pega cada cena antes de a cobertura entrar', async (t) => {
  const tl = ANUNCIO.mudo(ANUNCIO.lerDemo());
  const semCobertura = { ...tl, cenas: tl.cenas.map(({ params: { cobre, ...params }, ...cena }) => ({ ...cena, params })) };
  const cobertas = tl.cenas.filter((c) => c.params.cobre);
  assert.ok(cobertas.length >= 3, 'a demonstracao perdeu as coberturas');

  for (const cena of cobertas) {
    await t.test(cena.id, async () => {
      const [folha, fim] = [cena.inicio + calcularQuadroCompleto(tl, cena), cena.inicio + cena.duracao - 1];

      await assertIguais(await tela(tl, folha), await tela(semCobertura, folha), 'quadro da folha');
      assertDiferentes(await tela(tl, fim), await tela(semCobertura, fim), 'ultimo quadro, ja coberto');
    });
  }
});
