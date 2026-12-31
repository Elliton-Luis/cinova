// T46 comp. 7: o dedo do botão nunca passa por cima do aviso. Sem o texto, o lugar do aviso é fundo liso.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './anuncio_modelo_de_teste.ts';
import { normalizar } from './anuncio_de_teste.ts';
import { manchado, pontos } from './contraste_de_teste.ts';

prepararAuditoria();

const AVISO = 'Empresa fictícia. Anúncio feito para demonstração.';

test('T46 comp. 7: o aviso de teste tem 50 caracteres', () => assert.equal(AVISO.length, 50));

for (const formato of ['9:16', '16:9']) {
  test(`T46 comp. 7: em ${formato}, nada cobre o aviso de 50 caracteres enquanto o dedo toca o botao`, async () => {
    const cena = `venda_oferta | 4.5s | marca="Loja" chamada="Peça agora" apoio="Aberta hoje." contato="Na rua de cima" aviso="${AVISO}"`;
    const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, formato));
    const final = await tela(tl, tl.duracao - 1);
    const linhas = final.textos.filter((t) => normalizar(AVISO).includes(normalizar(t.texto)) && t.texto.length > 3);
    assert.ok(linhas.length > 0, 'aviso fora da tela');
    const caixas = linhas.flatMap((t) => t.caixas.map((c) => ({ ...c, y: c.y + t.letra * 0.2, a: c.a - t.letra * 0.4 })));

    for (let frame = Math.round(tl.formato.fps * 1); frame < tl.duracao; frame += Math.round(tl.formato.fps / 4)) {
      const sem = await tela(tl, frame, true);
      const sujeira = manchado(caixas.flatMap((c) => pontos(sem, c)));
      assert.ok(sujeira < 0.01, `quadro ${frame}: ${(sujeira * 100).toFixed(1)}% do aviso coberto`);
    }
  });
}
