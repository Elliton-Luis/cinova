// T46 itens 11 a 14 e 24 a 27: as 2 cores do cliente no anúncio de venda, quadro a quadro.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contraste, criarPaleta, FUNDOS } from '../perfis/anuncio_venda/cenas/comum/paleta.ts';
import { MODELO } from './anuncio_modelo_de_teste.ts';
import { assertDiferentes, mudados } from './anuncio_tela_de_teste.ts';
import { conferirContrasteDosTextos, luminancia, type Cor } from './contraste_de_teste.ts';
import { comCor } from './modelo_tela_de_teste.ts';

prepararAuditoria();

// As cores de hoje, sem cores do cliente.
const VERMELHO = [230, 65, 43];
const AMARELO = [247, 185, 40];
const VERDE = [31, 122, 77];
const CREME = [246, 239, 224];
const TINTA = [22, 19, 15];
const AZUL = [20, 45, 92];
const LARANJA = [242, 106, 27];
const PARES: [string, { destaque: string; destaque_secundario: string }][] = [
  ['azul e laranja', { destaque: '#142D5C', destaque_secundario: '#F26A1B' }],
  ['par claro', { destaque: '#FFE08A', destaque_secundario: '#CDE8FF' }],
];
const CLIENTE = PARES[0][1];

const GANCHO = 'venda_gancho | 3s | texto="Bateu a fome?" destaque="fome?"';
const OFERTA = 'venda_oferta | 3s | marca="Loja" chamada="Venha ver" apoio="Aberta hoje." aviso="Exemplo."';

type Tema = typeof CLIENTE | null;

async function desenhar(cena: string, tema: Tema = null, semTexto = false, parte = 0.8): Promise<Tela> {
  const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`));
  const frame = Math.min(tl.duracao - 1, Math.floor(tl.duracao * parte));
  return tela(tema ? { ...tl, tema: { ...tl.tema, ...tema } } : tl, frame, semTexto);
}

const fundoDe = (nome: string, tema: Tema = null) => desenhar(`${GANCHO} fundo=${nome}`, tema, true);

// A borda da chapa creme às vezes muda 1 px entre 2 desenhos iguais: só falha a diferença que se repete.
async function conferirMesmoFundo(a: string, b: string, tema: Tema, nome: string): Promise<void> {
  const medir = async () => mudados(await fundoDe(a, tema), await fundoDe(b, tema));
  const primeira = await medir();
  if (primeira < 0.0005) return;
  const segunda = await medir();
  assert.ok(segunda < 0.0005, `${nome}: deviam ser iguais (${primeira} e depois ${segunda})`);
}

test('T46 item 14: sem cores do cliente, cada fundo tem a cor de hoje', async () => {
  for (const [nome, cor] of [['vermelho', VERMELHO], ['amarelo', AMARELO], ['verde', VERDE], ['creme', CREME], ['tinta', TINTA]] as const) {
    assert.ok(comCor(await fundoDe(nome), [cor]) > 0.3, nome);
  }
});

test('T46 item 12: principal, secundaria e apoio valem vermelho, amarelo e verde, com e sem cores do cliente', async () => {
  for (const tema of [null, CLIENTE]) {
    for (const [novo, antigo] of [['principal', 'vermelho'], ['secundaria', 'amarelo'], ['apoio', 'verde']]) {
      await conferirMesmoFundo(novo, antigo, tema, `${novo} ${tema ? 'com' : 'sem'} cores`);
    }
  }
});

test('T46 item 11: as cores do cliente trocam o vermelho, o amarelo e o verde; creme e tinta ficam', async () => {
  assert.ok(comCor(await fundoDe('principal', CLIENTE), [AZUL]) > 0.3, 'principal');
  assert.ok(comCor(await fundoDe('secundaria', CLIENTE), [LARANJA]) > 0.3, 'secundaria');
  const apoio = await fundoDe('apoio', CLIENTE);
  assert.ok(comCor(apoio, [VERDE]) < 0.001, 'verde de hoje');
  assertDiferentes(apoio, await fundoDe('principal', CLIENTE), 'apoio e principal');
  assertDiferentes(apoio, await fundoDe('secundaria', CLIENTE), 'apoio e secundaria');
  for (const [nome, cor] of [['creme', CREME], ['tinta', TINTA]] as const) {
    assert.ok(comCor(await fundoDe(nome, CLIENTE), [cor]) > 0.3, nome);
  }
});

// Tarja, botão, celular e cobertura (no último quadro).
const PECAS: [string, number][] = [
  [`${GANCHO} fundo=creme`, 0.8],
  [`${OFERTA} fundo=creme`, 0.8],
  ['venda_feed | 5s | texto="Sexta chegou." parada="Oi" fundo=creme', 0.9],
  ['venda_conversa | 5s | mensagens="Oi;Quanto custa?" texto="Vem." fundo=creme', 0.9],
  [`${GANCHO} fundo=creme cobre=vermelho`, 1],
];

test('T46 item 11: tarja, botao, celular e cobertura nao guardam o vermelho nem o amarelo de hoje', async (t) => {
  for (const [cena, parte] of PECAS) {
    await t.test(cena, async () => {
      const quadro = await desenhar(cena, CLIENTE, false, parte);

      assert.ok(comCor(quadro, [VERMELHO, AMARELO]) < 0.0002, `sobrou: ${comCor(quadro, [VERMELHO, AMARELO])}`);
      assert.ok(comCor(quadro, [AZUL, LARANJA]) > 0.001, 'sem as cores do cliente');
    });
  }
});

for (const [nome, tema] of PARES) {
  test(`T46 item 13: contraste de 4,5 ou mais em todo fundo com ${nome}`, async (t) => {
    for (const fundo of ['principal', 'secundaria', 'apoio', 'creme', 'tinta']) {
      await t.test(fundo, async () => {
        for (const cena of [GANCHO, OFERTA]) {
          const com = await desenhar(`${cena} fundo=${fundo}`, tema);

          conferirContrasteDosTextos(com.textos, await desenhar(`${cena} fundo=${fundo}`, tema, true));
        }
      });
    }
  });
}

/** Fração do quadro em que o produto pôs um ponto claro o bastante para aparecer sobre a tinta (3:1). */
function claroDoProduto(com: Tela, sem: Tela): number {
  const piso = 3 * (luminancia(TINTA as Cor) + 0.05) - 0.05;
  let n = 0;
  for (let i = 0; i < com.rgb.length; i += 3) {
    const ponto: Cor = [com.rgb[i], com.rgb[i + 1], com.rgb[i + 2]];
    if (ponto.some((v, c) => Math.abs(v - sem.rgb[i + c]) > 8) && luminancia(ponto) >= piso) n++;
  }
  return n / (com.rgb.length / 3);
}

test('T46 item 13: o haltere aparece sobre o fundo tinta, com e sem cores do cliente', async () => {
  for (const tema of [null, CLIENTE]) {
    const sem = await desenhar(`${GANCHO} fundo=tinta`, tema, true);
    const com = await desenhar(`${GANCHO} fundo=tinta produto=haltere`, tema, true);

    assert.ok(claroDoProduto(com, sem) > 0.003, `${tema ? 'com' : 'sem'} cores: ${claroDoProduto(com, sem)}`);
  }
});

// Matiz em graus, separação dos canais e luminosidade (HSL) de uma cor #RRGGBB.
function medidas(cor: string): { matiz: number; separacao: number; luz: number } {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(cor.slice(i, i + 2), 16));
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = maior - menor;
  const h = !d ? 0 : maior === r ? ((g - b) / d + 6) % 6 : maior === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { matiz: h * 60, separacao: d, luz: (maior + menor) / 510 };
}
const entreMatizes = (a: number, b: number): number => Math.min(Math.abs(a - b), 360 - Math.abs(a - b));

// Cor 1, cor 2 e qual delas é a mais escura.
const DUPLAS: [string, string, 'vermelho' | 'amarelo'][] = [
  ['#142D5C', '#F26A1B', 'vermelho'],
  ['#FFE08A', '#CDE8FF', 'vermelho'],
  ['#1E6B3A', '#F7C62F', 'vermelho'],
  ['#F7C62F', '#1E6B3A', 'amarelo'],
  ['#7A1F3D', '#E8D5C4', 'vermelho'],
];

for (const [destaque, secundario, escura] of DUPLAS) {
  test(`T46 itens 24 e 25: o apoio de ${destaque} e ${secundario} tem so o matiz da cor mais escura`, () => {
    const { COR, FUNDOS: fundos } = criarPaleta(destaque, secundario);
    const [origem, apoio] = [medidas(COR[escura]), medidas(COR.verde)];

    assert.ok(entreMatizes(origem.matiz, apoio.matiz) <= 3, `matiz ${apoio.matiz} contra ${origem.matiz} (${COR.verde})`);
    assert.ok(Math.abs(origem.luz - apoio.luz) >= 0.12, `luminosidade ${apoio.luz} contra ${origem.luz} (${COR.verde})`);
    assert.ok(contraste(fundos.verde.fundo, fundos.verde.texto) >= 4.5, 'texto sobre o apoio');
  });
}

test('T46 item 26: cor mais escura sem matiz da apoio sem matiz', () => {
  for (const [destaque, secundario] of [['#000000', '#F26A1B'], ['#333333', '#FFE08A'], ['#FFFFFF', '#F4F4F4'], ['#8A8A8A', '#FFFFFF']]) {
    const { COR, FUNDOS: fundos } = criarPaleta(destaque, secundario);

    assert.ok(medidas(COR.verde).separacao <= 2, `${destaque}: ${COR.verde}`);
    assert.ok(contraste(fundos.verde.fundo, fundos.verde.texto) >= 4.5, `${destaque}: texto sobre o apoio`);
  }
});

test('T46 itens 24 e 25: o fundo apoio do quadro mostra o tom derivado e nao o da cor de origem', async () => {
  const { COR } = criarPaleta(CLIENTE.destaque, CLIENTE.destaque_secundario);
  const tom = [1, 3, 5].map((i) => parseInt(COR.verde.slice(i, i + 2), 16));
  const apoio = await fundoDe('apoio', CLIENTE);

  assert.ok(comCor(apoio, [tom]) > 0.3, COR.verde);
  assert.ok(comCor(apoio, [AZUL]) < 0.001, 'sobrou o azul');
});

test('T46 item 27: sem cor do cliente, a paleta e a de fabrica', () => {
  for (const paleta of [criarPaleta(), criarPaleta('#E5402A', '#1F7A4D')]) {
    assert.equal(paleta.doCliente, false);
    assert.equal(paleta.FUNDOS, FUNDOS);
  }
});
