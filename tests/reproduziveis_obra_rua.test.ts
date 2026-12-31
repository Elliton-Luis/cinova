// T45 correções 3 e 4: a rua tem asfalto desde o começo, e nenhuma tela é mais da metade fundo liso.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './obra_de_teste.ts';

prepararAuditoria();

const CENAS = [
  'obra_antes | 4s | titulo="A rua hoje." obra=rua',
  ...[1, 2, 3, 4].map((n) => `obra_etapa | 4s | numero=${n} titulo="Passo" obra=rua`),
  'obra_final | 4s | marca="Loja" chamada="Venha" obra=rua',
];

async function desenhar(cena: string, formato: string): Promise<Tela> {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, formato));
  return tela(tl, Math.floor(tl.duracao * 0.85), true);
}

function cores({ rgb }: Tela): number[][] {
  return Array.from({ length: rgb.length / 3 }, (_, i) => [rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2]]);
}

/** Fração do quadro na cor mais comum, com uma folga para a textura. */
function fundoLiso(quadro: Tela): number {
  const todos = cores(quadro);
  const contagem = new Map<string, number>();
  for (const cor of todos) contagem.set(cor.join(), (contagem.get(cor.join()) ?? 0) + 1);
  const comum = [...contagem].sort((a, b) => b[1] - a[1])[0][0].split(',').map(Number);
  return todos.filter((cor) => cor.every((v, i) => Math.abs(v - comum[i]) <= 8)).length / todos.length;
}

test('T45 correcao 3: a rua comeca com asfalto, um cinza escuro em boa parte do quadro', async () => {
  for (const formato of ['16:9', '9:16']) {
    const todos = cores(await desenhar(CENAS[0], formato));
    const asfalto = todos.filter(([r, g, b]) => Math.max(r, g, b) - Math.min(r, g, b) <= 18 && r >= 40 && r <= 140).length;

    assert.ok(asfalto / todos.length > 0.05, `${formato}: ${asfalto / todos.length}`);
  }
});

for (const formato of ['16:9', '9:16']) {
  test(`T45 correcao 4: em ${formato}, nenhuma cena da rua tem mais da metade de fundo vazio`, async (t) => {
    for (const cena of CENAS) {
      await t.test(cena.split(' titulo')[0].split(' marca')[0], async () => {
        const vazio = fundoLiso(await desenhar(cena, formato));

        assert.ok(vazio <= 0.5, `${(vazio * 100).toFixed(0)}% vazio`);
      });
    }
  });
}
