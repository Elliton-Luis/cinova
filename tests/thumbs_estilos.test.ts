// T28 comp. 5 a 7: a aparência de cada controle, medida nos pixels.
import { A, L, ciano, claro, corLisa, escuro, gerarOk, gravarLogo, gravarObra, lerImagem, magenta, meioX, opcao, umaVezNaFila, vermelho } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

gravarLogo();
const escura = corLisa('escura', '0x181818');
const rosa = corLisa('rosa', '0xC000C0');
const metades = gravarObra('metades', 'color=white:s=1280x720', 'drawbox=x=640:y=0:w=640:h=720:color=black:t=fill');
const rubra = corLisa('rubra', '0xD00000');
const rubroAzul = gravarObra('rubro_azul', 'color=0xC00000:s=1280x720', 'drawbox=x=640:y=0:w=640:h=720:color=0x0000C0:t=fill');
const em = (n: number, estilo: string, params: string) => opcao(n, estilo, params);

const media = (q: ReturnType<typeof lerImagem>, canal: number): number => {
  let soma = 0;
  for (let i = canal; i < q.rgb.length; i += 3) soma += q.rgb[i];
  return soma / (L * A);
};

// Cada geração custa um render: as opções vão juntas, de 3 em 3.
const cinza = corLisa('cinza', '0x505050');
const comLado = `imagem="${rosa}" texto="Lucro" carimbo="Fim"`;
const emRubra = `imagem="${rubra}" texto="HHHHHH"`;
const focoELuz = umaVezNaFila(() => gerarOk([
  em(1, 'cruza', `imagem="${rubroAzul}" texto="I" foco="0.1,0.5" zoom=3`),
  em(2, 'cruza', `imagem="${rubroAzul}" texto="I" foco="0.9,0.5" zoom=3`),
  em(3, 'cruza', `imagem="${cinza}" texto="I"`),
]));
const luzELado = umaVezNaFila(() => gerarOk([
  em(1, 'cruza', `imagem="${cinza}" texto="I" luz=1.8`),
  em(2, 'carimbo', comLado),
  em(3, 'carimbo', `${comLado} lado=direita`),
]));
const negativos = umaVezNaFila(() => gerarOk([
  em(1, 'cruza', `imagem="${metades}" texto="HHHHHHHH"`),
  em(2, 'cruza', emRubra),
  em(3, 'cruza', `${emRubra} negativo=cor`),
]));
const comLogo = (perfil: string, grupo: [string, string][]) => umaVezNaFila(() =>
  gerarOk(grupo.map(([estilo, textos], i) => em(i + 1, estilo, `imagem="${escura}" ${textos} logo=netflix`)), { perfil }));
const LOGO_A: [string, string][] = [
  ['risco', 'texto="Isso é" risco="ciência" resposta="fé."'], ['carimbo', 'texto="Plano" carimbo="Fim"'], ['desmorona', 'texto="Lucro"'],
];
// `papel` só existe em perfil que o permite.
const LOGO_B: [string, string][] = [['cruza', 'texto="Amém"'], ['papel', 'texto="Perderam"'], ['objeto', 'texto="Papel" frase="não era a flor"']];
const logosA = comLogo('ensaio_escuro', LOGO_A);
const logosB = comLogo('colagem_editorial', LOGO_B);

describe('T28: controles e estilos', { concurrency: true }, () => {
  test('comp. 5: foco e zoom escolhem a parte da obra que aparece', async () => {
    const g = await focoELuz();

    const [a, b] = [lerImagem(g.jpg(1)), lerImagem(g.jpg(2))];
    assert.ok(media(a, 0) > media(a, 2) + 60, 'foco à esquerda devia mostrar a parte vermelha');
    assert.ok(media(b, 2) > media(b, 0) + 60, 'foco à direita devia mostrar a parte azul');
  });

  test('comp. 5: luz clareia a obra', async () => {
    const [normal, clara] = await Promise.all([focoELuz(), luzELado()]);

    assert.ok(media(lerImagem(clara.jpg(1)), 1) > media(lerImagem(normal.jpg(3)), 1) * 1.25);
  });

  test('comp. 5: lado=direita troca a obra e o texto de lado', async () => {
    const g = await luzELado();

    const [a, b] = [lerImagem(g.jpg(2)), lerImagem(g.jpg(3))];
    assert.ok(meioX(a.pontos(claro)) < L / 2, 'o texto começa à esquerda');
    assert.ok(meioX(b.pontos(claro)) > L / 2, 'com lado=direita o texto vai para a direita');
    assert.ok(meioX(a.pontos(magenta)) > L / 2, 'a obra começa à direita');
    assert.ok(meioX(b.pontos(magenta)) < L / 2, 'com lado=direita a obra vai para a esquerda');
  });

  for (const [grupo, rodada] of [[LOGO_A, logosA], [LOGO_B, logosB]] as const) {
    test(`comp. 6: logo=<nome> põe o selo de carta em ${grupo.map(([e]) => e).join(', ')}`, async () => {
      const g = await rodada();

      grupo.forEach(([estilo], i) => assert.ok(lerImagem(g.jpg(i + 1)).conta(ciano) > 800, `sem o logo em ${estilo}`));
    });
  }

  test('comp. 7: cruza põe letra escura sobre a parte clara da obra e clara sobre a escura', async () => {
    const g = await negativos();

    const q = lerImagem(g.jpg(1));
    const esquerda = { x0: 40, x1: 599, y0: 0, y1: A - 1 };
    const direita = { x0: 680, x1: L - 41, y0: 0, y1: A - 1 };
    assert.ok(q.conta(claro, esquerda) > q.conta(escuro, esquerda), 'a parte clara da obra sumiu');
    assert.ok(q.conta(escuro, direita) > q.conta(claro, direita), 'a parte escura da obra sumiu');
    assert.ok(q.conta(escuro, esquerda) > 8000, 'sem letra escura na parte clara');
    assert.ok(q.conta(claro, direita) > 8000, 'sem letra clara na parte escura');
  });

  test('comp. 7: negativo=cor usa o negativo colorido', async () => {
    const g = await negativos();

    assert.ok(lerImagem(g.jpg(2)).conta(ciano) < 500, 'sem negativo=cor o negativo não é colorido');
    assert.ok(lerImagem(g.jpg(3)).conta(ciano) > 8000, 'o negativo do vermelho é ciano');
  });

  test('estilo risco: a linha do meio é riscada de vermelho', async () => {
    const g = await logosA();

    assert.ok(lerImagem(g.jpg(1)).conta(vermelho) > 1000);
  });
});
