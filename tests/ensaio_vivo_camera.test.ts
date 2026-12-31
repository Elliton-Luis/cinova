// T48 comp. 4 e 8: a câmera anda o tempo todo, pausa incluída, e não mostra a borda da imagem.
import { PARADA, linha, mudados, prepararVivo, tela, daCor, type Tela } from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararVivo();

/** Fração dos pontos dados que não mudam entre a imagem branca e a preta: não são da imagem. */
function foraDaImagem(branco: Tela, preto: Tela, escolher: (x: number, y: number) => boolean): number {
  let [total, iguais] = [0, 0];
  for (let y = 0; y < branco.altura; y++) {
    for (let x = 0; x < branco.largura; x++) {
      if (!escolher(x, y)) continue;
      const i = (y * branco.largura + x) * 3;
      total++;
      if (Math.abs(branco.rgb[i] - preto.rgb[i]) <= 6) iguais++;
    }
  }
  return iguais / total;
}

async function conferirBorda(params: string, formato: string, soADireita = false): Promise<void> {
  const [branco, preto] = ['branco', 'preto'].map((n) => linha(`== c1 vivo_quadro | 6s | imagem="${n}.png" ${params}`, formato));
  for (const frame of [24, 72, branco.duracao - 1]) {
    const a = await tela(branco, frame);
    const borda = (x: number, y: number) => (x === a.largura - 1 || (soADireita ? x > a.largura / 2 && (y === 0 || y === a.altura - 1)
      : x === 0 || y === 0 || y === a.altura - 1));
    const fora = foraDaImagem(a, await tela(preto, frame), borda);
    assert.ok(fora < 0.01, `quadro ${frame}: ${(fora * 100).toFixed(1)} % da borda fora da imagem`);
  }
}

for (const formato of ['16:9', '9:16']) {
  test(`T48 comp. 8: em ${formato}, pontos nos cantos nao mostram a borda da imagem`, async () => {
    await conferirBorda('camera="0,0,1;1,1,1;1,0,2;0,1,1.5"', formato);
  });

  test(`T48 comp. 8: em ${formato}, sem camera, a borda da imagem nao aparece`, async () => {
    await conferirBorda('', formato);
  });
}

test('T48 comp. 8: com lado=esquerda, a obra se dissolve no preto a esquerda e cobre a direita', async () => {
  await conferirBorda('lado=esquerda camera="0,0,1;1,1,1.3"', '16:9', true);
  const tl = linha(`== c1 vivo_quadro | 6s | imagem="branco.png" lado=esquerda ${PARADA}`);
  const { rgb, largura, altura } = await tela(tl, 72);
  const claro = (x: number) => rgb[(Math.floor(altura / 2) * largura + x) * 3];

  assert.ok(claro(1) < 40, `a esquerda nao esta escura: ${claro(1)}`);
  assert.ok(claro(largura - 20) > 150, `a direita nao mostra a obra: ${claro(largura - 20)}`);
});

test('T48 comp. 8: sem camera, a obra se aproxima devagar', async () => {
  const tl = linha('== c1 vivo_quadro | 6s | imagem="obra.png"');
  const [comeco, fim] = [daCor(await tela(tl, 24), 'vermelho').fracao, daCor(await tela(tl, tl.duracao - 1), 'vermelho').fracao];

  assert.ok(fim > comeco * 1.02 && fim < comeco * 1.6, `${comeco} virou ${fim}`);
});

for (const [tipo, params] of [
  ['vivo_quadro', 'imagem="quadrantes.png"'],
  ['vivo_definicao', 'imagem="quadrantes.png" termo="Juízo" significado="Pesar antes de decidir."'],
  ['vivo_troca', 'imagem="quadrantes.png" recorte="figura.png"'],
]) {
  test(`T48 comp. 4: ${tipo} continua em movimento na pausa, sem 2 s parados`, async () => {
    const tl = linha(`== c1 ${tipo} | 5s | pausa=3 ${params}`);
    assert.equal(tl.duracao, 192);
    const quadros: Tela[] = [];
    for (let f = 24; f < tl.duracao; f += 48) quadros.push(await tela(tl, f));
    quadros.slice(1).forEach((q, i) => assert.ok(mudados(quadros[i], q) > 0.0005, `parado entre ${1 + 2 * i} e ${3 + 2 * i} s`));
  });
}
