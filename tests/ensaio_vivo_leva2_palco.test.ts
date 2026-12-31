// T50 itens 10 e 11: a névoa na base das fileiras da multidão e a luz da lanterna dentro da tela em 9:16.
import { linha, PARADA, prepararVivo, tela, type Tela } from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararVivo();

const ponto = ({ rgb, largura }: Tela, x: number, y: number) => rgb.subarray((y * largura + x) * 3, (y * largura + x) * 3 + 3);
const amarelado = ([r, g, b]: Uint8Array) => r > 120 && g > 100 && b < 140;

for (const formato of ['16:9', '9:16']) {
  test(`T50 item 10: na multidao em ${formato}, a base das fileiras de tras se mistura ao fundo`, async () => {
    // Figura amarela sobre fundo magenta: corte seco é o azul saltar de quase 0 para o do fundo em 2 px.
    const tl = linha(`== c1 vivo_quadro | 8s | imagem="mundo.png" efeito=multidao recorte="figura.png" fundo_limpo="mundo.png" ${PARADA}`, formato);
    const q = await tela(tl, tl.duracao - 1);
    let [secos, figuras, naBase] = [0, 0, 0];
    for (let x = 0; x < q.largura; x++) {
      for (let y = 0; y < q.altura * 0.6; y++) {
        const [de, ate] = [ponto(q, x, y), ponto(q, x, y + 2)];
        if (amarelado(de)) figuras++;
        if (de[0] > 120 && de[1] > 120 && de[2] < 60 && ate[2] > 150 && ate[1] < 90) secos++;
      }
      if (amarelado(ponto(q, x, q.altura - 1))) naBase++;
    }

    assert.ok(figuras > q.largura, 'sem fileiras de tras');
    assert.ok(secos < q.largura * 0.02, `${secos} bases cortadas a seco`);
    assert.ok(naBase > 0, 'a fileira da frente nao sai pela borda de baixo');
  });
}

test('T50 item 11: na lanterna em 9:16, o ponto mais claro fica dentro da tela em 5 instantes', async () => {
  const tl = linha('== c1 vivo_quadro | 8s | imagem="branco.png" efeito=lanterna camera="0,0,1;1,0,1.5;0,1,1.5;1,1,1"', '9:16');
  // Só o começo e o meio: no fim a obra inteira clareia.
  for (const parte of [0.1, 0.22, 0.34, 0.46, 0.58]) {
    const q = await tela(tl, Math.floor(tl.duracao * parte));
    const claridade = Array.from({ length: q.largura * q.altura }, (_, i) => q.rgb[3 * i] + q.rgb[3 * i + 1] + q.rgb[3 * i + 2]);
    const maior = claridade.reduce((a, b) => Math.max(a, b), 0);
    const claros = claridade.flatMap((v, i) => (v >= maior - 12 ? [[i % q.largura, Math.floor(i / q.largura)]] : []));
    const [x, y] = [0, 1].map((e) => claros.reduce((s, p) => s + p[e], 0) / claros.length);

    assert.ok(maior > 200, `em ${parte}: sem luz (${maior})`);
    assert.ok(x > q.largura * 0.05 && x < q.largura * 0.95 && y > q.altura * 0.05 && y < q.altura * 0.95,
      `em ${parte}: a luz esta na borda (${Math.round(x)}, ${Math.round(y)})`);
  }
});
