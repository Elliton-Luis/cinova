// T46 comp. 5: os 9 produtos do anúncio, quadro a quadro.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO, PRODUTOS } from './anuncio_modelo_de_teste.ts';
import { assertDiferentes, assertIguais, conferirPresentes, conferirSemSobreposicao, mudados } from './anuncio_tela_de_teste.ts';
import { conferirContrasteDosTextos } from './contraste_de_teste.ts';

prepararAuditoria();

const GANCHO = 'venda_gancho | 4s | texto="Bateu a fome?"';

async function desenhar(cena: string, parte = 0.7, formato = '9:16') {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, formato));
  return tela(tl, Math.floor(tl.duracao * parte));
}

test('T46 comp. 5: cada um dos 9 produtos tem um desenho proprio, que se mexe', async () => {
  const quadros: [string, Tela][] = [];
  for (const produto of PRODUTOS) {
    const quadro = await desenhar(`${GANCHO} produto=${produto}`);
    for (const [outro, anterior] of quadros) assertDiferentes(quadro, anterior, `${produto} e ${outro}`);
    assert.ok(mudados(quadro, await desenhar(`${GANCHO} produto=${produto}`, 0.82)) > 0.0002, `${produto} parado`);
    quadros.push([produto, quadro]);
  }
});

test('T46 comp. 5: produto desconhecido vira sacola; sem o parametro, nao ha produto', async () => {
  const sacola = await desenhar(`${GANCHO} produto=sacola`);

  await assertIguais(await desenhar(`${GANCHO} produto=foguete`), sacola, 'desconhecido');
  assertDiferentes(await desenhar(GANCHO), sacola, 'sem produto');
});

test('T46 comp. 5: o produto aparece na oferta e na publicacao que faz parar', async () => {
  const oferta = 'venda_oferta | 4s | marca="Loja" chamada="Venha"';
  const feed = 'venda_feed | 5s | texto="Sexta chegou." parada="Oi"';
  for (const cena of [oferta, feed]) {
    assertDiferentes(await desenhar(`${cena} produto=pizza`, 0.9), await desenhar(`${cena} produto=cafe`, 0.9), cena);
  }
});

test('T46 comp. 5: o desenho grande nao atrapalha o texto, nos dois formatos', async () => {
  for (const formato of ['9:16', '16:9']) {
    const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${GANCHO} produto=pizza`, formato));
    const com = await tela(tl, tl.duracao - 2);

    conferirPresentes(com.textos, ['Bateu a fome?']);
    conferirSemSobreposicao(com.textos);
    conferirContrasteDosTextos(com.textos, await tela(tl, tl.duracao - 2, true));
  }
});
