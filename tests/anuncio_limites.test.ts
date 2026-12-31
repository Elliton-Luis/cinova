// T42 comp. 2, 3 e 4: valores fora da faixa, texto longo, destaque ausente e o mesmo quadro em dois renders.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizar, roteiroDeAnuncio } from './anuncio_de_teste.ts';
import {
  anuncioMudo, assertDiferentes, assertIguais, conferirDentro, conferirPresentes, conferirSemSobreposicao,
} from './anuncio_tela_de_teste.ts';

prepararAuditoria();

const linha = (cena: string, formato = '9:16') => anuncioMudo(roteiroDeAnuncio(`== c1 ${cena}`, formato));
const desenhar = (cena: string, frame?: number) => {
  const tl = linha(cena);
  return tela(tl, frame ?? tl.duracao - 2);
};
const junto = (t: Tela) => normalizar(t.textos.map((x) => x.texto).join(''));

test('T42 comp. 3: texto de 40 caracteres no gancho cabe nos dois formatos', async () => {
  const texto = 'Seu cliente entrou no concorrente agora.';
  assert.equal(texto.length, 40);
  for (const [formato, largura, altura] of [['9:16', 1080, 1920], ['16:9', 1920, 1080]] as const) {
    const tl = linha(`venda_gancho | 3s | texto="${texto}" destaque="concorrente"`, formato);
    const quadro = await tela(tl, tl.duracao - 2);

    conferirPresentes(quadro.textos, [texto]);
    conferirDentro(quadro.textos, largura, altura);
    conferirSemSobreposicao(quadro.textos);
  }
});

test('T42 comp. 4: destaque e riscado que nao estao no texto sao ignorados', async () => {
  const cena = 'venda_gancho | 3s | texto="Seu cliente passou."';
  const semNada = await desenhar(cena);

  await assertIguais(await desenhar(`${cena} destaque="abacaxi"`), semNada, 'destaque ausente');
  await assertIguais(await desenhar(`${cena} riscado="abacaxi"`), semNada, 'riscado ausente');
  assertDiferentes(await desenhar(`${cena} destaque="passou."`), semNada, 'destaque presente');
  assertDiferentes(await desenhar(`${cena} riscado="passou."`), semNada, 'riscado presente');
});

test('T42 comp. 2: fundo desconhecido usa o padrao (vermelho no gancho)', async () => {
  const cena = 'venda_gancho | 3s | texto="Seu cliente passou."';
  const padrao = await desenhar(cena);

  await assertIguais(await desenhar(`${cena} fundo=roxo`), padrao, 'fundo desconhecido');
  await assertIguais(await desenhar(`${cena} fundo=vermelho`), padrao, 'vermelho');
  assertDiferentes(await desenhar(`${cena} fundo=verde`), padrao, 'verde');
  const oferta = 'venda_oferta | 3s | marca="Loja" chamada="Venha"';
  await assertIguais(await desenhar(`${oferta} fundo=roxo`), await desenhar(oferta), 'fundo desconhecido na oferta');
});

test('T42 comp. 2: lista acima do limite mostra so o que cabe', async () => {
  const conversa = await desenhar('venda_conversa | 6s | mensagens="Um?;Dois?;Tres?;Quatro?;Cinco?;Seis?;Sete?"');
  const feed = await desenhar('venda_feed | 5s | texto="Seu" publicacoes="Um!;Dois!;Tres!;Quatro!;Cinco!;Seis!;Sete!" parada="Oi"');
  assert.match(junto(conversa), /um\?/);
  assert.doesNotMatch(junto(conversa), /seis\?|sete\?/);
  assert.doesNotMatch(junto(feed), /seis!|sete!/);
});

test('T42: as mensagens chegam uma a uma', async () => {
  const cena = 'venda_conversa | 5s | mensagens="Primeira?;Segunda?;Terceira?;Ultima?"';

  assert.doesNotMatch(junto(await desenhar(cena, 1)), /ultima\?/);
  conferirPresentes((await desenhar(cena)).textos, ['Primeira?', 'Segunda?', 'Terceira?', 'Ultima?']);
});

test('T42: o mesmo quadro sai igual em dois renders', async () => {
  const cena = 'venda_conversa | 5s | mensagens="Primeira?;Segunda?" texto="Agora."';
  const primeiro = await desenhar(cena, 40);
  await desenhar(cena, 100);

  await assertIguais(await desenhar(cena, 40), primeiro, 'quadro 40');
});
