// T12 comp. 3, 4, 5, 6 e 8: tamanho da letra, faixa da legenda livre e só o texto escrito no roteiro.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, prepararAuditoria, PROPORCOES, roteiroEmTela, tela, type Tela } from './auditoria_de_teste.ts';
import { CENAS, CHAPEU, CREDITO, linhaDaCena } from './cenas_de_teste_t12.ts';
import { topoDaLegenda } from './legenda_de_teste.ts';

prepararAuditoria();

const normal = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
const PEQUENOS = [CHAPEU, CREDITO].map(normal);
const SEM_TEXTO = ['imagem', 'esq_imagem', 'dir_imagem', 'entrada', 'marca', 'foco'];
const PARAMS_DE_TEXTO = [
  'chapeu', 'termo', 'origem', 'significado', 'texto', 'titulo', 'credito', 'resposta',
  'esq_texto', 'dir_texto', 'final_titulo', 'final_texto',
];

function conferirLetras(t: Tela, formato: string): void {
  const [normalMin, pequenoMin] = formato === '16:9' ? [30, 24] : [36, 28];
  for (const x of t.textos) {
    const minimo = PEQUENOS.some((p) => p.includes(normal(x.texto))) ? pequenoMin : normalMin;
    assert.ok(x.letra >= minimo - 0.5, `"${x.texto}" com ${x.letra.toFixed(1)} px; mínimo ${minimo}`);
  }
}

/** Texto dentro do quadro e acima da legenda; obra que não é o quadro inteiro, também acima. */
function conferirFaixa(t: Tela, largura: number, altura: number, topo: number): void {
  for (const x of t.textos) {
    for (const c of x.caixas) {
      assert.ok(c.x >= -1 && c.x + c.l <= largura + 1 && c.y >= -1, `"${x.texto}" sai do quadro`);
      assert.ok(c.y + c.a <= topo + 2, `"${x.texto}" desce a ${c.y + c.a}; a legenda começa em ${topo}`);
    }
  }
  for (const c of t.imagens) {
    const cheia = c.l >= largura * 0.95 && c.y + c.a >= altura * 0.95;
    assert.ok(cheia || c.y + c.a <= topo + 2, `obra emoldurada desce a ${c.y + c.a}; a legenda começa em ${topo}`);
  }
}

function conferirConteudo(t: Tela, params: Record<string, string>): void {
  const escrito = normal(Object.entries(params).filter(([n]) => !SEM_TEXTO.includes(n)).map(([, v]) => v).join(' '));
  const soltos = t.textos.map((x) => normal(x.texto)).filter((s) => !escrito.includes(s));
  assert.deepEqual(soltos, [], 'a tela diz o que o roteiro não escreveu');
  const visto = normal(junto(t)).replaceAll(' ', '');
  const faltam = PARAMS_DE_TEXTO.filter((n) => params[n])
    .filter((n) => !normal(params[n]).split(' ').every((p) => visto.includes(p.replaceAll(' ', ''))));
  assert.deepEqual(faltam, [], 'parâmetros que não aparecem');
}

for (const [formato, largura, altura] of PROPORCOES) {
  const topo = topoDaLegenda(largura, altura);
  for (const [tipo, params] of Object.entries(CENAS)) {
    test(`T12 ${formato} ${tipo}: letra, faixa da legenda e conteúdo`, async (t) => {
      const tl = roteiroEmTela(linhaDaCena(tipo, params), formato);
      const vista = await tela(tl, tl.duracao - 2);
      // O dueto mostra o final depois do crescimento, e o começo tem os textos dos lados.
      const antes = tipo === 'ensaio_dueto' ? await tela(tl, 40) : null;
      const soTexto = tipo === 'ensaio_dueto' || /comparacao|mapa|linha/.test(tipo);
      await t.test('letra', () => [vista, antes].forEach((v) => v && conferirLetras(v, formato)));
      await t.test('faixa', () => [vista, antes].forEach((v) => v && conferirFaixa(v, largura, altura, topo)));
      if (!soTexto) await t.test('conteúdo', () => conferirConteudo(vista, params));
    });
  }
}
