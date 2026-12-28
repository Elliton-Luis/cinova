// T12, itens 16 e 17: títulos alinhados na comparação e o primeiro quadro no centro. Com render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, prepararAuditoria, roteiroEmTela, tela, type Tela, type Texto } from './auditoria_de_teste.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararAuditoria();

/** Os textos da tela que são pedaços do parâmetro, na ordem. */
function pedacos(t: Tela, param: string): Texto[] {
  const achados = t.textos.filter((x) => param.toLowerCase().split(/\s+/).includes(x.texto.toLowerCase()));
  assert.ok(achados.length > 0, `"${param}" fora da tela: ${junto(t)}`);
  return achados;
}
const caixas = (t: Texto[]) => t.flatMap((x) => x.caixas);
const topo = (t: Texto[]) => Math.min(...caixas(t).map((c) => c.y));

const TITULOS: [string, string, string][] = [
  ['lenda e documentos', 'A lenda', 'Os documentos'],
  ['titulo que ocupa duas linhas', 'Fé', 'Aquilo que se vê'],
  ['palavra longa', 'Desproporcionalidade', 'Ala 2'],
];
const [ESQ, DIR] = ['Arruinou Holanda inteira', 'Ninguém achou falidos'];
const comparacao = (esq: string, dir: string, extra = '') =>
  `== c1 ensaio_comparacao | 6s | esq_titulo="${esq}" esq_texto="${ESQ}" dir_titulo="${dir}" dir_texto="${DIR}" ${extra}`;

test('T12 item 16: os dois titulos tem a mesma letra e a mesma base, e os textos a mesma linha', async (t) => {
  for (const [nome, esq, dir] of TITULOS) {
    await t.test(nome, async () => {
      const tl = roteiroEmTela(comparacao(esq, dir));
      const q = await tela(tl, tl.duracao - 2);
      const [a, b] = [pedacos(q, esq), pedacos(q, dir)];
      // A base: a da primeira linha de cada título.
      const base = (p: Texto[]) => Math.min(...caixas(p).map((c) => c.y + c.a));

      assert.ok(Math.abs(a[0].letra - b[0].letra) <= 0.5, `letras ${a[0].letra} e ${b[0].letra}`);
      assert.ok(Math.abs(base(a) - base(b)) <= 3, `linhas de base ${base(a)} e ${base(b)}`);
      assert.ok(Math.abs(topo(pedacos(q, ESQ)) - topo(pedacos(q, DIR))) <= 3, 'textos em linhas diferentes');
    });
  }
  for (const formato of ['16:9', '9:16']) {
    await t.test(`${formato}: a palavra longa diminui antes de quebrar`, async () => {
      const palavra = 'Desproporcionalidade';
      const tl = roteiroEmTela(comparacao(palavra, 'Ala 2'), formato);
      const q = await tela(tl, tl.duracao - 2);
      const linhas = caixas(pedacos(q, palavra));

      assert.equal(new Set(linhas.map((c) => Math.round(c.y / 8))).size, 1, 'a palavra quebrou');
      assert.ok(linhas.every((c) => c.x >= 0 && c.x + c.l <= tl.formato.largura), 'a palavra sai da tela');
      assert.ok(Math.abs(pedacos(q, palavra)[0].letra - pedacos(q, 'Ala 2')[0].letra) <= 0.5);
    });
  }
});

test('T12 item 17: o primeiro quadro fica no centro ate o segundo chegar', async (t) => {
  const falas = falaCom(['agora', 0], ['porta', 90]);
  const quando = 'quando_dir_titulo="porta" quando_dir_texto="porta"';
  for (const [formato, lado] of [['16:9', 'x'], ['9:16', 'y']] as const) {
    await t.test(formato, async () => {
      const tl = roteiroEmTela(comparacao('A lenda', 'Os documentos', quando), formato, falas);
      const [antes, depois] = [await tela(tl, 60), await tela(tl, tl.duracao - 2)];
      const total = lado === 'x' ? tl.formato.largura : tl.formato.altura;
      const meio = (q: Tela, params: string[]) => {
        const c = params.flatMap((p) => caixas(pedacos(q, p)));
        const [de, ate] = [c.map((k) => k[lado]), c.map((k) => k[lado] + (lado === 'x' ? k.l : k.a))];
        return (Math.min(...de) + Math.max(...ate)) / 2 / total;
      };
      const primeiro = ['A lenda', ESQ];
      // O centro é o do par no fim da cena (em 9:16 a legenda sobe o centro da área útil).
      const centro = meio(depois, [...primeiro, 'Os documentos', DIR]);

      assert.ok(!junto(antes).includes('documentos'), 'o segundo chegou antes da fala');
      assert.ok(Math.abs(meio(antes, primeiro) - centro) <= 0.08, `primeiro quadro em ${meio(antes, primeiro).toFixed(2)}, centro ${centro.toFixed(2)}`);
      assert.ok(meio(depois, primeiro) < centro - 0.08, `depois do segundo, o primeiro fica em ${meio(depois, primeiro).toFixed(2)}`);
    });
  }
});
