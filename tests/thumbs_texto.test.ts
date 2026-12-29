// T28 comp. 4 e 8 e "Nunca texto cortado, nem carimbo que cubra a palavra inteira", medidos nos pixels.
import { A, L, caixaDe, claro, corLisa, gerarOk, iguais, lerImagem, luz, opcao, umaVezNaFila, vermelho, type Caixa } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const obra = corLisa('escura', '0x181818');
const em = (n: number, estilo: string, textos: string) => opcao(n, estilo, `imagem="${obra}" ${textos}`);
const LARGO = 'M'.repeat(24); // o pior caso: 24 letras largas, sem quebra
const MARGEM = 6;
const BORDAS: Caixa[] = [
  { x0: 0, x1: L - 1, y0: 0, y1: MARGEM }, { x0: 0, x1: L - 1, y0: A - 1 - MARGEM, y1: A - 1 },
  { x0: 0, x1: MARGEM, y0: 0, y1: A - 1 }, { x0: L - 1 - MARGEM, x1: L - 1, y0: 0, y1: A - 1 },
];

function dentroDaTela(arquivo: string): void {
  const q = lerImagem(arquivo);
  assert.ok(q.conta(claro) > 1500, 'o texto não apareceu');
  assert.equal(BORDAS.reduce((s, b) => s + q.conta(claro, b) + q.conta(vermelho, b), 0), 0, 'texto ou carimbo na borda');
}

/** Os blocos claros ligados entre si: cada letra inteira é um, cada caco é outro. */
function blocos(arquivo: string): (Caixa & { area: number })[] {
  const q = lerImagem(arquivo);
  const visto = new Uint8Array(L * A);
  const achados: (Caixa & { area: number })[] = [];
  for (const { x, y } of q.pontos(claro)) {
    if (visto[y * L + x]) continue;
    visto[y * L + x] = 1;
    const fila = [[x, y]];
    for (let i = 0; i < fila.length; i++) {
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
        const [nx, ny] = [fila[i][0] + dx, fila[i][1] + dy];
        if (nx < 0 || ny < 0 || nx >= L || ny >= A || visto[ny * L + nx] || !q.tem(nx, ny, claro)) continue;
        visto[ny * L + nx] = 1;
        fila.push([nx, ny]);
      }
    }
    if (fila.length >= 40) achados.push({ ...caixaDe(fila.map(([px, py]) => ({ x: px, y: py }))), area: fila.length });
  }
  return achados.sort((a, b) => a.x0 - b.x0);
}

// Cada geração custa um render: as opções vão juntas, de 3 em 3.
const tresGrandes = umaVezNaFila(() => gerarOk([
  em(1, 'risco', `texto="${LARGO}" risco="${LARGO}" resposta="${LARGO}"`),
  em(2, 'carimbo', `texto="${LARGO}" carimbo="${'M'.repeat(12)}"`),
  em(3, 'desmorona', `texto="${LARGO}" chapeu="Ainda é o"`),
]));
const outrosECarimbo = umaVezNaFila(() => gerarOk([
  em(1, 'cruza', `texto="${LARGO}"`),
  em(2, 'objeto', `texto="${LARGO}" frase="eles não compraram a flor"`),
  em(3, 'carimbo', 'texto="Lucro" carimbo="Cancelado"'),
]));
// O ensaio_escuro não permite `papel`; a barra conta nos 24 caracteres.
const papelGrande = umaVezNaFila(() => gerarOk(
  [em(1, 'papel', `texto="${'M'.repeat(11)} / ${'M'.repeat(10)}"`)], { perfil: 'colagem_editorial' }));
const quebraEMetade = umaVezNaFila(() => gerarOk([
  em(1, 'cruza', 'texto="MMMM MMMM"'),
  em(2, 'cruza', 'texto="MMMM / MMMM"'),
  em(3, 'desmorona', 'texto="IIIIIIII"'), // "I" é um retângulo: letra inteira é um bloco alto e cheio.
]));
const quebraNoCarimbo = umaVezNaFila(() => gerarOk([em(1, 'carimbo', 'texto="MM / MM" carimbo="Fim"')]));
const caixas = (a: string, b: string, c: string) => umaVezNaFila(() => gerarOk([
  em(1, 'carimbo', `texto="${a}" carimbo="Fim"`),
  em(2, 'cruza', `texto="${b}"`),
  em(3, 'risco', `texto="Isso é" risco="${c}" resposta="fé"`),
]));
const minusculas = caixas('razão', 'amém', 'ciência');
const maiusculas = caixas('RAZÃO', 'AMÉM', 'CIÊNCIA');

describe('T28: o texto na tela', { concurrency: true }, () => {
  test('comp. 4: risco, carimbo e desmorona com 24 letras largas não saem da tela', async () => {
    const g = await tresGrandes();

    dentroDaTela(g.jpg(1));
    dentroDaTela(g.jpg(2));
    dentroDaTela(g.jpg(3));
  });

  test('comp. 4: cruza e objeto com 24 letras largas não saem da tela', async () => {
    const g = await outrosECarimbo();

    dentroDaTela(g.jpg(1));
    // Objeto pode usar fundo claro de papel: mede a tinta que contrasta com o canto.
    const objeto = lerImagem(g.jpg(2));
    const fundo = luz(objeto.rgb[0], objeto.rgb[1], objeto.rgb[2]);
    const tinta = (r: number, gg: number, b: number) => Math.abs(luz(r, gg, b) - fundo) > 100;
    assert.ok(objeto.conta(tinta) > 1500, 'o texto do objeto não apareceu');
    assert.equal(BORDAS.reduce((s, b) => s + objeto.conta(tinta, b), 0), 0, 'texto cortado no objeto');
  });

  test('comp. 4: papel com duas linhas largas não sai da tela', async () => {
    const g = await papelGrande();

    const papel = lerImagem(g.jpg(1));
    assert.ok(papel.conta(vermelho) > 500, 'o texto vermelho do papel não apareceu');
    assert.equal(BORDAS.reduce((s, b) => s + papel.conta(vermelho, b), 0), 0, 'texto cortado no papel');
  });

  test('comp. 4: " / " dentro de texto quebra a linha no carimbo', async () => {
    const g = await quebraNoCarimbo();

    const letras = blocos(g.jpg(1));
    assert.ok(letras.some((a) => letras.some((b) => b.y0 > a.y1)), 'as letras ficaram numa linha só');
  });

  test('comp. 4: no cruza, que tem uma linha só, " / " vale como espaço', async () => {
    const g = await quebraEMetade();

    assert.ok(iguais(g.jpg(1), g.jpg(2)), 'com a barra devia sair igual a com o espaço');
  });

  test('comp. 4: nos estilos de letra forte o texto sai em maiúsculas', async () => {
    const [a, b] = await Promise.all([minusculas(), maiusculas()]);

    for (const n of [1, 2, 3]) assert.ok(iguais(a.jpg(n), b.jpg(n)), `thumb_${n}`);
  });

  test('comp. 8: desmorona deixa a primeira metade da palavra inteira e quebra o resto', async () => {
    const g = await quebraEMetade();

    const todos = blocos(g.jpg(3));
    const altura = Math.max(...todos.map((b) => b.y1 - b.y0 + 1));
    for (const b of todos.slice(0, 4)) {
      assert.ok(b.y1 - b.y0 + 1 >= altura * 0.95, `letra baixa: ${JSON.stringify(b)}`);
      assert.ok(b.area / ((b.x1 - b.x0 + 1) * (b.y1 - b.y0 + 1)) > 0.8, `letra quebrada: ${JSON.stringify(b)}`);
    }
    assert.ok(todos.length > 10, `nada desmoronou: ${todos.length} blocos`);
  });

  test('Nunca: o carimbo não cobre a palavra inteira', async () => {
    const g = await outrosECarimbo();

    const q = lerImagem(g.jpg(3));
    const carimbo = caixaDe(q.pontos(vermelho));
    const palavra = q.pontos(claro);
    const livres = palavra.filter((p) => p.x < carimbo.x0 || p.x > carimbo.x1 || p.y < carimbo.y0 || p.y > carimbo.y1);
    assert.ok(palavra.length > 1500, 'a palavra não apareceu');
    assert.ok(livres.length > palavra.length * 0.3, `só ${livres.length} de ${palavra.length} pixels livres do carimbo`);
  });
});
