// T43 comp. 2: lista acima de 5, desenho desconhecido e número fora da faixa. E o mesmo quadro em dois renders.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { assertDiferentes, assertIguais } from './anuncio_tela_de_teste.ts';
import { explicativoMudo, roteiroExplicativo } from './explicativo_de_teste.ts';

prepararAuditoria();

const CINCO = 'pessoa;celular;documento;loja;predio';

async function desenhar(cena: string, parte = 0.7) {
  const tl = explicativoMudo(roteiroExplicativo(`== c1 ${cena}`));
  return tela(tl, Math.floor(tl.duracao * parte));
}
const mapa = (desenhos: string) => desenhar(`explica_mapa | 4s | desenhos="${desenhos}" estado=aceso`, 0.95);
const etapa = (numero: number, desenhos = CINCO) =>
  desenhar(`explica_etapa | 4s | desenhos="${desenhos}" numero=${numero} titulo="Passo"`);

test('T43 comp. 2: lista acima de 5 fica com os 5 primeiros', async () => {
  const cinco = await mapa(CINCO);

  await assertIguais(await mapa(`${CINCO};caminhao;dinheiro`), cinco, '7 desenhos');
  assertDiferentes(await mapa('pessoa;celular;documento'), cinco, '3 desenhos');
});

test('T43 comp. 2: desenho desconhecido vira a caixa', async () => {
  const caixa = await mapa('pessoa;caixa;loja');

  await assertIguais(await mapa('pessoa;foguete;loja'), caixa, 'no mapa');
  assertDiferentes(await mapa('pessoa;celular;loja'), caixa, 'outro desenho');
  const pergunta = (d: string) => desenhar(`explica_pergunta | 4s | texto="Oi" desenho=${d}`);
  await assertIguais(await pergunta('foguete'), await pergunta('caixa'), 'na pergunta');
});

test('T43 comp. 2: numero fora de 1 ao total usa o mais proximo', async () => {
  const [primeira, ultima] = [await etapa(1), await etapa(5)];

  assertDiferentes(primeira, ultima, 'etapas 1 e 5');
  await assertIguais(await etapa(0), primeira, 'numero 0');
  await assertIguais(await etapa(-3), primeira, 'numero -3');
  await assertIguais(await etapa(6), ultima, 'numero 6');
  await assertIguais(await etapa(7, `${CINCO};caminhao;dinheiro`), ultima, 'numero 7 com 7 desenhos');
});

test('T43: o mesmo quadro sai igual em dois renders', async () => {
  const cena = `explica_etapa | 4s | desenhos="${CINCO}" numero=2 titulo="Passo"`;
  const primeiro = await desenhar(cena, 0.3);
  await desenhar(cena, 0.9);

  await assertIguais(await desenhar(cena, 0.3), primeiro, 'quadro a 30%');
});
