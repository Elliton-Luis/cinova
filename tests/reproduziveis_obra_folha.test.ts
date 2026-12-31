// T45 correção 9: a folha rápida mostra cada etapa da obra com os rótulos.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import { test } from 'node:test';
import { calcularQuadroCompleto } from '../engine/render/folha_rapida.ts';
import { conferirPresentes } from './anuncio_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

prepararAuditoria();

const ROTULOS = ['Sapata', 'Alvenaria', 'Telhado'];

for (const obra of ['casa', 'predio', 'rua']) {
  test(`T45 correcao 9: na folha rapida, as etapas de ${obra} saem com os rotulos`, async (t) => {
    for (const numero of [1, 2, 3, 4]) {
      await t.test(`etapa ${numero}`, async () => {
        const cena = `obra_etapa | 5s | numero=${numero} titulo="Passo" rotulos="${ROTULOS.join(';')}" obra=${obra}`;
        const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`));
        const quadro = await tela(tl, calcularQuadroCompleto(tl, tl.cenas[0]));

        conferirPresentes(quadro.textos.filter((x) => x.opacidade >= 0.9), ROTULOS);
      });
    }
  });
}
