// T46 comp. 1 a 3: o `tema_do_desenho` e os 4 desenhos novos, quadro a quadro.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { assertDiferentes, assertIguais } from './anuncio_tela_de_teste.ts';
import { DESENHOS, MODELO } from './explicativo_de_teste.ts';

prepararAuditoria();

async function desenhar(cena: string) {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`));
  return tela(tl, Math.floor(tl.duracao * 0.6));
}

const LISTA = 'desenhos="pessoa;celular;documento"';
// Cena e se ela mostra o que o tema muda (pacote, tela do celular, cartões ou o que a pessoa segura).
const CENAS: [string, boolean][] = [
  ['explica_pergunta | 4s | texto="E agora?" desenho=celular', true],
  [`explica_mapa | 4s | ${LISTA} estado=aceso`, true],
  [`explica_etapa | 4s | ${LISTA} numero=1 titulo="Passo"`, true],
  ['explica_acao | 4s | marca="Loja" acao="Venha"', false],
];

for (const [cena, mudaComOTema] of CENAS) {
  test(`T46 comp. 1: em ${cena.split(' ')[0]}, sem o parametro vale entrega, e desconhecido vale servico`, async () => {
    const [sem, servico] = [await desenhar(cena), await desenhar(`${cena} tema_do_desenho=servico`)];

    await assertIguais(await desenhar(`${cena} tema_do_desenho=entrega`), sem, 'entrega');
    await assertIguais(await desenhar(`${cena} tema_do_desenho=xyz`), servico, 'desconhecido');
    if (mudaComOTema) assertDiferentes(servico, sem, 'servico e entrega');
  });
}

test('T46 comp. 1: saude, documento e servico sao diferentes na tela do celular', async () => {
  const [cena] = CENAS[0];
  const [servico, saude, documento] = [
    await desenhar(`${cena} tema_do_desenho=servico`),
    await desenhar(`${cena} tema_do_desenho=saude`),
    await desenhar(`${cena} tema_do_desenho=documento`),
  ];

  assertDiferentes(saude, servico, 'saude e servico');
  assertDiferentes(documento, servico, 'documento e servico');
  assertDiferentes(saude, documento, 'saude e documento');
});

test('T46 comp. 3: os 4 desenhos novos nao caem na caixa', async () => {
  const pergunta = (d: string) => desenhar(`explica_pergunta | 4s | texto="Oi" desenho=${d}`);
  const caixa = await pergunta('caixa');

  for (const desenho of DESENHOS.slice(10)) assertDiferentes(await pergunta(desenho), caixa, desenho);
});
