// T46 item 19: os rótulos do mapa aceso, deitado, ficam longe da borda de baixo.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conferirPresentes } from './anuncio_tela_de_teste.ts';
import { MODELO } from './explicativo_de_teste.ts';

prepararAuditoria();

const MAPAS: [string, string[]][] = [
  ['pessoa;celular;documento', ['Pedido', 'Conferência', 'Entrega']],
  ['pessoa;celular;documento;loja;predio', ['Pedido', 'Conferência', 'Separação', 'Transporte', 'Entrega']],
];

for (const [desenhos, rotulos] of MAPAS) {
  test(`T46 item 19: com ${rotulos.length} estacoes, os rotulos ficam a 40 px ou mais da borda de baixo`, async () => {
    const cena = `explica_mapa | 5s | desenhos="${desenhos}" estado=aceso titulo="O caminho" rotulos="${rotulos.join(';')}"`;
    const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, '16:9'));
    const fim = await tela(tl, tl.duracao - 1);

    conferirPresentes(fim.textos, rotulos);
    for (const texto of fim.textos.filter((t) => rotulos.some((r) => r.includes(t.texto.trim())))) {
      // A caixa da fonte reserva uma sobra embaixo das letras.
      const base = Math.max(...texto.caixas.map((c) => c.y + c.a)) - texto.letra * 0.2;
      assert.ok(base <= 1080 - 40, `"${texto.texto}" termina em ${Math.round(base)} de 1080`);
    }
  });
}

const ESTACOES: [string, string[]][] = [
  MAPAS[0],
  ['pessoa;celular;documento;loja', ['Pedido', 'Conferência', 'Separação', 'Entrega']],
  MAPAS[1],
];

for (const [desenhos, rotulos] of ESTACOES) {
  test(`T43 comp. 3: em 9:16, com ${rotulos.length} estacoes, a caixa do rotulo termina em 1574 ou antes`, async () => {
    const cena = `explica_mapa | 5s | desenhos="${desenhos}" estado=aceso titulo="O caminho" rotulos="${rotulos.join(';')}"`;
    const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, '9:16'));
    const fim = await tela(tl, tl.duracao - 1);

    conferirPresentes(fim.textos, rotulos);
    for (const texto of fim.textos.filter((t) => rotulos.some((r) => r.includes(t.texto.trim())))) {
      const base = Math.max(...texto.caixas.map((c) => c.y + c.a));
      assert.ok(base <= 1574, `"${texto.texto}" termina em ${Math.round(base)}`);
    }
  });
}
