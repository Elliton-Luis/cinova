// T12, itens 11 e 13: crédito sobre obra clara, e credito e foco na frase com imagem. Com render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { junto, prepararAuditoria, PROPORCOES, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { conferirContraste } from './contraste_de_teste.ts';

prepararAuditoria();

const CREDITO = 'Gerard ter Borch, Mulher lavando as mãos, 1655';
const cheia = (extra: string) => `== c1 ensaio_imagem | 5s | imagem="claro.png" modo=cheia movimento=nenhum credito="${CREDITO}" ${extra}`;

const brilho = (t: Tela, x: number, y: number) => {
  const i = (y * t.largura + x) * 3;
  return 0.2126 * t.rgb[i] + 0.7152 * t.rgb[i + 1] + 0.0722 * t.rgb[i + 2];
};
/** O maior salto de brilho entre pontos a 3 de distância (12 px da composição). */
function maiorDegrau(t: Tela): number {
  let maior = 0;
  for (let y = 0; y < t.altura - 3; y++) {
    for (let x = 0; x < t.largura - 3; x++) {
      const v = brilho(t, x, y);
      maior = Math.max(maior, Math.abs(v - brilho(t, x + 3, y)), Math.abs(v - brilho(t, x, y + 3)));
    }
  }
  return maior;
}
/** Quanto o brilho varia ao longo da linha e da coluna do crédito. Uma faixa é igual em um dos sentidos; um oval, em nenhum. */
function variacao(t: Tela, cx: number, cy: number): [number, number] {
  const linha = Array.from({ length: t.largura }, (_, x) => brilho(t, x, cy));
  const coluna = Array.from({ length: t.altura }, (_, y) => brilho(t, cx, y));
  const faixa = (v: number[]) => Math.max(...v) - Math.min(...v);
  return [faixa(linha), faixa(coluna)];
}

test('T12 item 11: o credito sobre obra clara e legivel, sem mancha oval', async (t) => {
  for (const [formato] of PROPORCOES) {
    await t.test(`${formato} contraste`, () => conferirContraste(cheia(''), formato));
    await t.test(`${formato} escurecimento sem borda e sem mancha`, async () => {
      const tl = roteiroEmTela(cheia(''), formato);
      const [com, sem] = [await tela(tl, tl.duracao - 2), await tela(tl, tl.duracao - 2, true)];
      const c = com.textos.find((x) => x.texto.includes('Borch'))?.caixas[0];
      assert.ok(c, `crédito fora da tela: ${junto(com)}`);
      const [linha, coluna] = variacao(sem, Math.round((c.x + c.l / 2) / 4), Math.round((c.y + c.a / 2) / 4));

      assert.ok(maiorDegrau(sem) <= 30, `salto de ${maiorDegrau(sem).toFixed(0)} em 12 px`);
      assert.ok(Math.min(linha, coluna) <= 30, `mancha: o brilho varia ${linha.toFixed(0)} na linha e ${coluna.toFixed(0)} na coluna`);
    });
  }
});

const frase = (extra: string) => `== c1 ensaio_frase | 5s | imagem="quadrantes.png" movimento=nenhum texto="Fé" ${extra}`;

test('T12 item 13: a frase com imagem aceita credito e foco sem aviso, e mostra o credito', async () => {
  const roteiro = interpretarRoteiro(`titulo: F\nperfil: ensaio_escuro\n${frase('credito="Autor Zulu" foco="0.2,0.8"')}\n`);
  const r = validarRoteiroContraPerfil(roteiro, carregarPerfil('ensaio_escuro'), 'sem_voz');
  const tl = roteiroEmTela(frase('credito="Autor Zulu"'));

  assert.deepEqual([...r.erros, ...r.avisos].filter((a) => /credito|foco/.test(a)), []);
  assert.match(junto(await tela(tl, tl.duracao - 2)), /autor zulu/);
});

test('T12 item 13: o foco escolhe a parte da obra que aparece', async () => {
  // Em 9:16 a obra 16:9 é cortada dos lados. Os quadrantes: vermelho e azul à esquerda, verde e amarelo à direita.
  const canto = async (foco: string) => {
    const tl = roteiroEmTela(frase(`foco="${foco}"`), '9:16');
    const q = await tela(tl, tl.duracao - 2, true);
    const i = (20 * q.largura + 20) * 3;
    return [q.rgb[i], q.rgb[i + 1], q.rgb[i + 2]];
  };
  const [[r1, g1], [r2, g2]] = [await canto('0,0'), await canto('1,0')];

  assert.ok(r1 > g1 + 40, `foco à esquerda: ${r1},${g1}`);
  assert.ok(g2 > r2 + 40, `foco à direita: ${r2},${g2}`);
});
