// T46 item 21: a faixa do topo, as abas e os textos do botão e do formulário, quadro a quadro.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizar } from './anuncio_de_teste.ts';
import { assertDiferentes, assertIguais, conferirPresentes, conferirSemSobreposicao } from './anuncio_tela_de_teste.ts';
import { MODELO } from './lancamento_de_teste.ts';

prepararAuditoria();

const ITENS = 'itens="Ana|Corte;Bruno|Barba"';
const CENAS = {
  lanca_tela: `lanca_tela | 4s | produto="Loja" titulo="Pedidos." ${ITENS}`,
  lanca_acao: 'lanca_acao | 4s | titulo="Marque." campo="Nome" digitado="Diego"',
  lanca_resultado: `lanca_resultado | 4s | titulo="Pronto." ${ITENS} novo="Caio|Corte"`,
};

async function desenhar(cena: string, parte = 0.85) {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`));
  return tela(tl, Math.floor(tl.duracao * parte));
}

const junto = (t: Tela) => normalizar(t.textos.map((x) => x.texto).join(''));
const alturaDe = (t: Tela, texto: string): number => {
  const achado = t.textos.find((x) => x.texto.trim() === texto);
  assert.ok(achado, `sem "${texto}" na tela`);
  return achado.caixas[0].y;
};

for (const cena of [CENAS.lanca_tela, CENAS.lanca_resultado]) {
  const tipo = cena.split(' ')[0];

  test(`T46 item 21: em ${tipo}, sem topo vale semana; as abas e nenhum mudam a faixa`, async () => {
    const semana = await desenhar(cena);
    const abas = await desenhar(`${cena} topo="Abertos;Na cozinha;Prontos"`);
    const nenhum = await desenhar(`${cena} topo=nenhum`);

    await assertIguais(await desenhar(`${cena} topo=semana`), semana, 'semana');
    conferirPresentes(abas.textos, ['Abertos', 'Na cozinha', 'Prontos']);
    conferirSemSobreposicao(abas.textos);
    assertDiferentes(nenhum, semana, 'nenhum');
    assert.ok(alturaDe(nenhum, 'Ana') < alturaDe(semana, 'Ana') - 20, 'a lista nao subiu');
    assert.ok(nenhum.textos.length < semana.textos.length, 'os dias continuam na tela');
  });
}

test('T46 item 21: a primeira aba fica ativa, e mais de 4 abas ficam com as 4 primeiras', async () => {
  const [ab, ba] = [await desenhar(`${CENAS.lanca_tela} topo="Abertos;Prontos"`), await desenhar(`${CENAS.lanca_tela} topo="Prontos;Abertos"`)];
  const corDe = (t: Tela, texto: string) => t.textos.find((x) => x.texto.trim() === texto)?.cor;

  assert.equal(corDe(ab, 'Abertos'), corDe(ba, 'Prontos'), 'a primeira aba tem o mesmo estilo');
  assertDiferentes(ab, ba, 'ordem das abas');
  const cinco = await desenhar(`${CENAS.lanca_tela} topo="Um;Dois;Tres;Quatro;Cinco"`);
  assert.doesNotMatch(junto(cinco), /cinco/);
});

for (const [parametro, padrao, novo] of [['botao_da_tela', 'Adicionar', 'Lançar pedido'], ['titulo_do_formulario', 'Novo', 'Outra mesa']]) {
  test(`T46 item 21: ${parametro} troca o texto "${padrao}"`, async () => {
    let [antes, depois, trocado] = [0, 0, false];
    for (const cena of Object.values(CENAS)) {
      for (const parte of [0.4, 0.85]) {
        const [hoje, outro] = [await desenhar(cena, parte), await desenhar(`${cena} ${parametro}="${novo}"`, parte)];
        antes += hoje.textos.filter((x) => x.texto.trim() === padrao).length;
        depois += outro.textos.filter((x) => x.texto.trim() === padrao).length;
        trocado ||= junto(outro).includes(normalizar(novo));
      }
    }

    assert.ok(antes > 0, `"${padrao}" nao aparece em nenhuma cena`);
    assert.equal(depois, 0, `"${padrao}" continua na tela`);
    assert.ok(trocado, `"${novo}" nao aparece`);
  });
}

test('T46 item 21: 1 aba so esta fora de 2 a 4, e a faixa fica a do padrao', async () => {
  await assertIguais(await desenhar(`${CENAS.lanca_tela} topo="Abertos"`), await desenhar(CENAS.lanca_tela), '1 aba');
});
