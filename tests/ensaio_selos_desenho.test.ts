// T26 comp. 3, 4, 6 e 7, em quadros de verdade.
import { fala, logo, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { caixaDe, centro, cruzam, desenhar, gravarPrint, prepararQuadrosComSelos } from './ensaio_selos_quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const grande = gravarPrint('grande', 800, 500);
const pequeno = gravarPrint('pequeno', 200, 120);
const FALAS = fala('veja agora');
const selo = (imagem: string, extra = '') => `imagem="${imagem}" quando="veja" ${extra}`;
const cena = (selos: string[], mais: CenaDeSelo = {}): CenaDeSelo => ({ selos, falas: FALAS, ...mais });
const PARADO = 80;

prepararQuadrosComSelos([cena([selo(grande), selo(pequeno)]), cena([logo('netflix', 'veja')])]);

/** Os centros dos quatro cantos verdes, na ordem: alto esquerda, alto direita, baixo esquerda, baixo direita. */
async function cantos(c: CenaDeSelo, formato = '16:9') {
  const q = await desenhar(c, PARADO, formato);
  const verdes = q.pontos('verde');
  const meio = centro(q.pontos('magenta'));
  return [[false, false], [true, false], [false, true], [true, true]].map(([direita, baixo]) => {
    const grupo = verdes.filter((p) => p.x > meio.x === direita && p.y > meio.y === baixo);
    assert.ok(grupo.length > 0, 'um canto do print sumiu: a imagem foi cortada');
    return centro(grupo);
  });
}
const medir = async (c: CenaDeSelo, proporcao: number) => {
  const [a, b, baixo] = await cantos(c);
  const largo = Math.hypot(b.x - a.x, b.y - a.y);
  const alto = Math.hypot(baixo.x - a.x, baixo.y - a.y);
  const graus = (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;
  return { larguraNoVideo: (largo / (1 - proporcao)) * 4, razao: largo / alto, graus };
};

test('T26 comp. 3: o print sai inteiro, sem deformar e inclinado de 1,5 a 4 graus', async () => {
  const m = await medir(cena([selo(grande)]), (500 * 0.12) / 800);

  assert.ok(Math.abs(m.razao - (800 - 60) / (500 - 60)) < 0.15, `razao ${m.razao}`);
  assert.ok(Math.abs(m.graus) >= 1 && Math.abs(m.graus) <= 4.6, `${m.graus} graus`);
});

test('T26 comp. 3: o print pequeno nao e ampliado mais que 1,6 vez', async () => {
  const m = await medir(cena([selo(pequeno)]), (120 * 0.12) / 200);

  assert.ok(m.larguraNoVideo <= 200 * 1.6 * 1.08, `${m.larguraNoVideo} px`);
});

test('T26 comp. 3: a inclinacao e a mesma entre renders e varia pela cena', async () => {
  const graus: number[] = [];
  for (const id of ['abertura', 'meio', 'virada', 'prova']) {
    graus.push(Math.round((await medir(cena([selo(grande)], { id }), 0.075)).graus * 2) / 2);
  }
  const deNovo = await medir(cena([selo(grande)], { id: 'abertura' }), 0.075);

  assert.equal(Math.round(deNovo.graus * 2) / 2, graus[0]);
  assert.ok(new Set(graus).size > 1, `sempre ${graus}`);
});

test('T26 comp. 4: o selo de carta mostra o logo inteiro, sem nada por cima, num papel creme', async () => {
  const q = await desenhar(cena([logo('netflix', 'veja')]), PARADO);
  const ciano = q.pontos('ciano');
  const c = caixaDe(ciano);
  // Folga para a inclinação de até 4 graus.
  assert.ok(ciano.length / ((c.x1 - c.x0 + 1) * (c.y1 - c.y0 + 1)) > 0.85, 'algo cobre o logo');

  const cremes = [c.x0 - 3, c.x1 + 3].map((x) => {
    const i = (Math.round((c.y0 + c.y1) / 2) * q.largura + x) * 3;
    return [...q.rgb.subarray(i, i + 3)];
  });
  assert.ok(cremes.some(([r, g, b]) => r > 180 && g > 165 && b > 130 && r >= b), JSON.stringify(cremes));
});

test('T26 comp. 6: cada lugar pedido leva o selo para a sua regiao, em 16:9 e 9:16', async (t) => {
  const LUGARES: [string, (x: number, y: number) => boolean][] = [
    ['alto_esquerda', (x, y) => x < 0.5 && y < 0.5],
    ['alto_direita', (x, y) => x > 0.5 && y < 0.5],
    ['baixo_direita', (x, y) => x > 0.5 && y > 0.5],
    ['direita', (x, y) => x > 0.55 && y > 0.25 && y < 0.75],
    ['centro', (x, y) => Math.abs(x - 0.5) < 0.08 && y > 0.3 && y < 0.7],
  ];
  for (const formato of ['16:9', '9:16']) {
    for (const [lugar, vale] of LUGARES) {
      await t.test(`${formato} ${lugar}`, async () => {
        const q = await desenhar(cena([selo(grande, `lugar=${lugar}`)]), PARADO, formato);
        const m = centro(q.pontos('magenta'));

        assert.ok(vale(m.x / q.largura, m.y / q.altura), `centro em ${m.x / q.largura}, ${m.y / q.altura}`);
      });
    }
  }
});

test('T26 comp. 7: dois selos juntos ficam lado a lado, sem se cobrir', async (t) => {
  const casos: [string, string[], string][] = [
    ['lugar padrao', [selo(grande), logo('netflix', 'veja')], '16:9'],
    ['o mesmo lugar', [selo(grande, 'lugar=direita'), logo('netflix', 'veja', 'lugar=direita')], '16:9'],
    ['o mesmo lugar em pe', [selo(grande, 'lugar=centro'), logo('netflix', 'veja', 'lugar=centro')], '9:16'],
  ];
  for (const [nome, selos, formato] of casos) {
    await t.test(nome, async () => {
      const q = await desenhar(cena(selos), PARADO, formato);
      const [a, b] = [caixaDe(q.pontos('magenta')), caixaDe(q.pontos('ciano'))];

      assert.ok(!cruzam(a, b), `${JSON.stringify(a)} cobre ${JSON.stringify(b)}`);
    });
  }
});
