// T39 comp. 1, 2, 4 e 5: o lugar, o tamanho, a sombra, a transparência, `selo=nao`, a folha e a repetição.
import { iguais, lerImagem, caixaDe, tamanhoDoJpeg, umaVezNaFila, luz, type Caixa, type Pixel } from './thumbs_de_teste.ts';
import { VERDE, caixa, criarRaiz, gerarOkNaRaiz, linha, liso, rgbDe } from './thumbs_selo_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { describe, test } from 'node:test';

const verde: Pixel = (r, g, b) => g > 140 && r < 90 && b < 90;
const ALTO_DIREITO: Caixa = { x0: 1140, x1: 1251, y0: 28, y1: 139 };
const ALTO_ESQUERDO: Caixa = { x0: 28, x1: 139, y0: 28, y1: 139 };

const perto = (achada: Caixa, esperada: Caixa) => {
  for (const lado of ['x0', 'x1', 'y0', 'y1'] as const) {
    assert.ok(Math.abs(achada[lado] - esperada[lado]) <= 2, `${lado}: ${JSON.stringify(achada)} != ${JSON.stringify(esperada)}`);
  }
};

const inteiro = criarRaiz({ 'selo.png': liso(VERDE, '512x512') });
const claro = inteiro.obra('claro', liso('0xC0C0C0', '1280x720'));
const rodarInteiro = () => gerarOkNaRaiz(inteiro, [linha(1, claro), linha(2, claro, 'lado=direita'), linha(3, claro, 'selo=nao')]);
const primeira = umaVezNaFila(rodarInteiro);
const segunda = umaVezNaFila(rodarInteiro);

// Selo pequeno e com borda transparente: só o miolo (metade do lado) é verde.
const vazado = criarRaiz({ 'selo.png': `color=black@0.0:s=64x64,format=rgba,${caixa(16, 16, 32, 32, `${VERDE}@1`)}:replace=1` });
const cinza = vazado.obra('cinza', liso('0x808080', '1280x720'));
const transparente = umaVezNaFila(() => gerarOkNaRaiz(vazado, [linha(1, cinza)]));

describe('T39: o selo na thumb', { concurrency: true }, () => {
  test('comp. 2: o selo tem 112 px, a 28 px do alto e da direita', async () => {
    const g = await primeira();

    perto(caixaDe(lerImagem(g.jpg(1)).pontos(verde)), ALTO_DIREITO);
  });

  test('comp. 2: com lado=direita o selo vai para o alto à esquerda', async () => {
    const g = await primeira();

    perto(caixaDe(lerImagem(g.jpg(2)).pontos(verde)), ALTO_ESQUERDO);
  });

  test('comp. 4: selo=nao tira o selo daquela thumb', async () => {
    const g = await primeira();

    assert.equal(lerImagem(g.jpg(3)).conta(verde), 0);
  });

  test('comp. 2: há uma sombra leve em volta do selo', async () => {
    const g = await primeira();

    const [com, sem] = [lerImagem(g.jpg(1)), lerImagem(g.jpg(3))];
    const lum = (q: ReturnType<typeof lerImagem>, i: number) => luz(q.rgb[i], q.rgb[i + 1], q.rgb[i + 2]);
    const quedas: number[] = [];
    for (let y = 16; y <= 156; y++) {
      for (let x = 1128; x <= 1263; x++) {
        const dentro = x >= 1139 && x <= 1252 && y >= 27 && y <= 140;
        const i = (y * 1280 + x) * 3;
        if (!dentro) quedas.push(lum(sem, i) - lum(com, i));
      }
    }
    assert.ok(quedas.filter((q) => q > 6).length > 200, 'não há sombra');
    assert.ok(Math.max(...quedas) < 160, 'a sombra não é leve');
  });

  test('comp. 2: fora do canto do selo a thumb não muda', async () => {
    const g = await primeira();

    const [com, sem] = [rgbDe(g.jpg(1)), rgbDe(g.jpg(3))];
    let soma = 0;
    let comSinal = 0;
    const de = 200 * 1280 * 3;
    for (let i = de; i < com.length; i++) {
      soma += Math.abs(com[i] - sem[i]);
      comSinal += com[i] - sem[i];
    }
    const [media, desvio] = [soma / (com.length - de), comSinal / (com.length - de)];
    // O desvio com sinal acusa escurecimento; a média tolera a recompressão do JPEG.
    assert.ok(Math.abs(desvio) <= 0.2, `desvio médio com sinal ${desvio}`);
    assert.ok(media < 2.2, `diferença média ${media}`);
  });

  test('comp. 1 e 2: selo pequeno ocupa os mesmos 112 px, e a parte transparente mostra a obra', async () => {
    const g = await transparente();

    perto(caixaDe(lerImagem(g.jpg(1)).pontos(verde)), { x0: 1168, x1: 1223, y0: 56, y1: 111 });
    const q = lerImagem(g.jpg(1));
    const [r, gg, b] = q.rgb.subarray((34 * 1280 + 1146) * 3, (34 * 1280 + 1146) * 3 + 3);
    assert.ok(r > 90 && gg > 90 && b > 90, `o canto transparente escureceu: ${r},${gg},${b}`);
  });

  test('comp. 5: a folha mostra as thumbs com o selo, nos dois tamanhos', async () => {
    const g = await primeira();
    const folha = path.join(g.pasta, 'folha.jpg');
    const { largura } = tamanhoDoJpeg(folha);
    const rgb = rgbDe(folha);
    const conta = (x0: number, y0: number, w: number, h: number) => {
      let n = 0;
      for (let y = y0; y < y0 + h; y++) {
        for (let x = x0; x < x0 + w; x++) {
          const i = (y * largura + x) * 3;
          if (verde(rgb[i], rgb[i + 1], rgb[i + 2])) n++;
        }
      }
      return n;
    };

    assert.ok(conta(8 + 1140, 8 + 28, 112, 112) > 11_000, 'sem selo na thumb grande da folha');
    assert.ok(conta(1296, 8, 168, 94) > 100, 'sem selo na thumb pequena da folha');
    assert.equal(conta(0, 2 * 736, largura, 736), 0, 'a thumb com selo=nao ganhou selo na folha');
  });

  test('Precisões: a mesma entrada dá os mesmos bytes', async () => {
    const [a, b] = await Promise.all([primeira(), segunda()]);

    for (const n of [1, 2, 3]) assert.ok(iguais(a.jpg(n), b.jpg(n)), `thumb_${n} mudou`);
    assert.ok(iguais(path.join(a.pasta, 'folha.jpg'), path.join(b.pasta, 'folha.jpg')), 'a folha mudou');
  });
});
