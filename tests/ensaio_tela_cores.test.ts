// T12 comp. 10 e 13: obra com o brilho original, luz e sépia a pedido.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { prepararAuditoria, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { type Cor, luminancia, pontos } from './contraste_de_teste.ts';

prepararAuditoria();

const obra = async (tipo: string, params: string) => {
  const tl = roteiroEmTela(`== c1 ${tipo} | 4s | titulo="Obra" ${params}`);
  return tela(tl, 60);
};
const MOLDURA = 'movimento=nenhum';

/** Os pontos do miolo da maior imagem da tela. */
function miolo(t: Tela): Cor[] {
  const c = [...t.imagens].sort((a, b) => b.l * b.a - a.l * a.a)[0];
  assert.ok(c, 'sem obra na tela');
  return pontos(t, { x: c.x + c.l / 4, y: c.y + c.a / 4, l: c.l / 2, a: c.a / 2 });
}
const parte = (cores: Cor[], vale: (c: Cor) => boolean) => cores.filter(vale).length / cores.length;
const vermelhoPuro = ([r, g, b]: Cor) => r >= 243 && g <= 14 && b <= 14;
const brilho = (cores: Cor[]) => cores.reduce((s, c) => s + luminancia(c), 0) / cores.length;
const tudo = (t: Tela) => pontos(t, { x: 0, y: 0, l: t.largura * 4, a: t.altura * 4 });

test('T12 comp. 10 e 13: a obra emoldurada tem a cor original, sem sepia', async () => {
  for (const tipo of ['ensaio_imagem_texto', 'ensaio_definicao', 'ensaio_imagem']) {
    const t = await obra(tipo, `imagem="vermelho.png" ${MOLDURA}`);
    assert.ok(parte(miolo(t), vermelhoPuro) >= 0.9, `${tipo}: a obra mudou de cor`);
  }
});

test('T12 comp. 13: tom=sepia liga o tom, e tom=original e o padrao', async () => {
  const com = (extra: string) => obra('ensaio_imagem_texto', `imagem="vermelho.png" ${MOLDURA} ${extra}`);
  const [padrao, sepia, original] = [await com(''), await com('tom=sepia'), await com('tom=original')];

  assert.ok(parte(miolo(sepia), vermelhoPuro) < 0.05, 'o sépia não mudou a cor');
  assert.ok(parte(miolo(original), vermelhoPuro) >= 0.9);
  assert.ok(Math.abs(brilho(miolo(original)) - brilho(miolo(padrao))) < 0.01);
});

test('T12 comp. 10: luz clareia e escurece a obra', async () => {
  const com = async (extra: string) => brilho(miolo(await obra('ensaio_imagem_texto', `imagem="cinza.png" ${MOLDURA} ${extra}`)));
  const [padrao, clara, escura] = [await com(''), await com('luz=2'), await com('luz=0.5')];

  assert.ok(padrao >= luminancia([90, 90, 90]), `obra escurecida: ${padrao}`);
  assert.ok(clara > padrao * 1.4 && escura < padrao * 0.75, `${escura} < ${padrao} < ${clara}`);
});

test('T12 comp. 10: na tela cheia a obra continua clara longe do texto', async () => {
  // Uma obra de brilho médio (160): a quase branca tem o brilho reduzido (comp. 19).
  const t = await obra('ensaio_imagem', 'imagem="medio.png" modo=cheia movimento=nenhum');

  // Comp. 18: a obra inteira pode escurecer de leve; longe do texto ela continua clara.
  assert.ok(parte(tudo(t), ([r, g, b]) => Math.min(r, g, b) >= 100) >= 0.3, 'a obra inteira escureceu muito');
});
