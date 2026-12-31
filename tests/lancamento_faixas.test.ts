// T44: lista acima de 5 e item sem "|". E o mesmo quadro em dois renders.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { assertDiferentes, assertIguais, conferirPresentes } from './anuncio_tela_de_teste.ts';
import { MODELO } from './lancamento_de_teste.ts';

prepararAuditoria();

async function desenhar(itens: string, parte = 0.85) {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 lanca_tela | 4s | produto="Loja" titulo="Tudo aqui." itens="${itens}"`));
  return tela(tl, Math.floor(tl.duracao * parte));
}

const CINCO = 'Um|a;Dois|b;Tres|c;Quatro|d;Cinco|e';

test('T44: lista acima de 5 fica com os 5 primeiros', async () => {
  const cinco = await desenhar(CINCO);

  await assertIguais(await desenhar(`${CINCO};Seis|f;Sete|g`), cinco, '7 itens');
  assertDiferentes(await desenhar('Um|a;Dois|b'), cinco, '2 itens');
});

test('T44: item sem "|" sai so com o texto', async () => {
  conferirPresentes((await desenhar('Primeiro;Segundo')).textos, ['Primeiro', 'Segundo']);
});

test('T44: o mesmo quadro sai igual em dois renders', async () => {
  const primeiro = await desenhar(CINCO, 0.3);
  await desenhar(CINCO, 0.9);

  await assertIguais(await desenhar(CINCO, 0.3), primeiro, 'quadro a 30%');
});
