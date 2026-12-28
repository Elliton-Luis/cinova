// T12 comp. 22: até 0,5 s depois do começo, toda cena mostra o título, a obra ou a primeira palavra.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepararAuditoria, PROPORCOES, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { CENAS, CHAPEU, CREDITO, linhaDaCena } from './cenas_de_teste_t12.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

// A fala só começa aos 3 s: o tempo da voz não pode deixar a tela vazia até lá.
const FALA = falaCom(['porta', 72], ['aberta', 80]);
const MEIO_SEGUNDO = 12;
const FORA_DA_CONTA = [CHAPEU, CREDITO].map((s) => s.toLowerCase());

/** Obra na tela, ou texto que não é só o rótulo nem o crédito, com opacidade de se ver. */
function temConteudo(t: Tela): boolean {
  const texto = t.textos.some((x) => x.opacidade >= 0.3 && !FORA_DA_CONTA.some((f) => f.includes(x.texto.toLowerCase())));
  return texto || t.imagens.length > 0;
}

for (const [formato] of PROPORCOES) {
  test(`T12 comp. 22 ${formato}: nenhuma cena comeca vazia`, async (t) => {
    for (const [tipo, params] of Object.entries(CENAS)) {
      await t.test(tipo, async () => {
        const tl = roteiroEmTela(linhaDaCena(tipo, params), formato, FALA);

        assert.ok(temConteudo(await tela(tl, MEIO_SEGUNDO)), 'só há fundo aos 0,5 s');
      });
    }
  });
}

test('T12 comp. 22: depois da troca, a cena nova tambem mostra conteudo em 0,5 s', async () => {
  const tl = roteiroEmTela(
    '== a ensaio_frase | 4s | texto="Antes"\n== b ensaio_frase | 6s | chapeu="Rótulo alfa" texto="Depois de tudo"',
    '16:9', falaCom(['antes', 0], ['depois', 180]),
  );
  const q = await tela(tl, tl.cenas[1].inicio + MEIO_SEGUNDO);

  assert.ok(q.textos.some((x) => x.opacidade >= 0.3 && /depois/i.test(x.texto)), 'a cena nova está vazia');
});
