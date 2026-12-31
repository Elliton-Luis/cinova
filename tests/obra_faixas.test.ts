// T45: obra e número fora da faixa, listas longas e o mesmo quadro em dois renders.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { assertDiferentes, assertIguais } from './anuncio_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

prepararAuditoria();

async function desenhar(cena: string, parte = 0.8) {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`));
  return tela(tl, Math.floor(tl.duracao * parte));
}
const etapa = (resto: string, numero = 3) => desenhar(`obra_etapa | 4s | titulo="Passo" numero=${numero} ${resto}`);

test('T45: obra desconhecida ou ausente vale casa; predio e rua sao outros desenhos', async () => {
  const casa = await etapa('obra=casa');

  await assertIguais(await etapa('obra=ponte'), casa, 'desconhecida');
  await assertIguais(await etapa(''), casa, 'ausente');
  const [predio, rua] = [await etapa('obra=predio'), await etapa('obra=rua')];
  assertDiferentes(predio, casa, 'predio');
  assertDiferentes(rua, casa, 'rua');
  assertDiferentes(rua, predio, 'rua e predio');
});

test('T45: numero fora de 1 a 4 usa o mais proximo', async () => {
  const [primeira, ultima] = [await etapa('', 1), await etapa('', 4)];

  assertDiferentes(primeira, ultima, 'etapas 1 e 4');
  await assertIguais(await etapa('', 0), primeira, 'numero 0');
  await assertIguais(await etapa('', 9), ultima, 'numero 9');
});

test('T45: rotulos e itens acima de 3 ficam com os 3 primeiros', async () => {
  await assertIguais(await etapa('rotulos="Um;Dois;Tres;Quatro"'), await etapa('rotulos="Um;Dois;Tres"'), 'rotulos');
  const dados = (itens: string) => desenhar(`obra_dados | 4s | itens="${itens}"`);
  await assertIguais(await dados('1|a;2|b;3|c;4|d'), await dados('1|a;2|b;3|c'), 'itens');
});

test('T45: o mesmo quadro sai igual em dois renders', async () => {
  const cena = 'obra_etapa | 4s | titulo="Passo" numero=2';
  const primeiro = await desenhar(cena, 0.3);
  await desenhar(cena, 0.9);

  await assertIguais(await desenhar(cena, 0.3), primeiro, 'quadro a 30%');
});
