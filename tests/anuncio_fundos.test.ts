// T42 comp. 6: o texto, o destaque e a chamada têm contraste nos 5 fundos.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { roteiroDeAnuncio } from './anuncio_de_teste.ts';
import { anuncioMudo } from './anuncio_tela_de_teste.ts';
import { conferirContrasteDosTextos } from './contraste_de_teste.ts';

prepararAuditoria();

const CENAS = [
  'venda_gancho | 3s | texto="Seu cliente passou direto." destaque="passou direto."',
  'venda_oferta | 3s | marca="Loja Modelo" chamada="Venha ver" apoio="Aberta hoje." contato="Na rua de cima" aviso="Exemplo."',
];

for (const fundo of ['creme', 'tinta', 'vermelho', 'amarelo', 'verde']) {
  test(`T42 comp. 6: contraste de 4,5 ou mais no fundo ${fundo}`, async (t) => {
    for (const cena of CENAS) {
      await t.test(cena.split(' ')[0], async () => {
        const tl = anuncioMudo(roteiroDeAnuncio(`== c1 ${cena} fundo=${fundo}`));
        const com = await tela(tl, tl.duracao - 2);

        conferirContrasteDosTextos(com.textos, await tela(tl, tl.duracao - 2, true));
      });
    }
  });
}
