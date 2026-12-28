// T26 comp. 6 e 16: o selo no lugar padrão diante do carimbo da cena.
import { fala, gravarCor, logo, noAcervo, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { caixaDe, cruzam, desenhar, gravarPrint, prepararQuadrosComSelos, type Caixa } from './ensaio_selos_quadro_de_teste.ts';
import { caixaDoSelo, tinta } from './ensaio_selos_tamanho_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const PARADO = 200;
const ERRO_DA_MEDIDA = 0.03;
const OBRAS = ['obra_larga', 'obra_alta'];
gravarCor(noAcervo('originais', 'selos', 'obra_larga.png'), '0x202020', '1600x900');
gravarCor(noAcervo('originais', 'selos', 'obra_alta.png'), '0x202020', '600x800');
const largo = gravarPrint('largo', 1600, 500);
const outro = gravarPrint('outro_largo', 1600, 600);
const falas = fala('veja agora');
const print = (imagem: string) => `imagem="${imagem}" quando="veja"`;
const cena = (tipo: string, params: string, selos: string[]): CenaDeSelo => ({ tipo, params, selos, falas });
const comCarimbo = (obra: string, selos: string[]) =>
  cena('ensaio_imagem', `imagem="originais/selos/${obra}.png" carimbo="NÃO É PROVA"`, selos);

const SELOS: { nome: string; selos: string[]; minimo: number; cores: ('magenta' | 'ciano')[] }[] = [
  { nome: 'logo', selos: [logo('netflix', 'veja')], minimo: 0.85, cores: ['ciano'] },
  { nome: 'print largo', selos: [print(largo)], minimo: 0.75, cores: ['magenta'] },
  // Os dois prints têm a mesma cor: uma caixa só abraça o par, que fica lado a lado.
  { nome: 'dois prints', selos: [print(largo), print(outro)], minimo: 0.75, cores: ['magenta'] },
];

// Tudo o que vai ao pacote: as obras, os prints e o logo.
prepararQuadrosComSelos([
  ...OBRAS.map((obra) => comCarimbo(obra, [print(largo), print(outro)])),
  cena('ensaio_frase', 'texto="Ideia"', [logo('netflix', 'veja')]),
]);

type Quadro = Awaited<ReturnType<typeof desenhar>>;
const vermelhos = (q: Quadro) => Array.from({ length: q.largura * q.altura }, (_, i) => i).filter((i) => {
  const [r, g, b] = q.rgb.subarray(i * 3, i * 3 + 3);
  return r > 140 && r - g > 55 && r - b > 55 && g < 150 && b < 140;
}).map((i) => ({ x: i % q.largura, y: Math.floor(i / q.largura) }));
/** As caixas do papel de cada selo; com dois prints, cada mancha magenta separada dá a sua. */
function caixasDosSelos(q: Quadro, cores: ('magenta' | 'ciano')[]): Caixa[] {
  return cores.flatMap((cor) => {
    let resto = q.pontos(cor);
    const caixas: Caixa[] = [];
    while (resto.length > 20) {
      const c = caixaDoSelo(q, [resto[0]]);
      caixas.push(c);
      resto = resto.filter((p) => !cruzam(c, caixaDe([p])));
    }
    return caixas;
  });
}
const perto = (caixas: Caixa[], folga: number) => (p: { x: number; y: number }) =>
  caixas.some((c) => cruzam(c, { x0: p.x - folga, x1: p.x + folga, y0: p.y - folga, y1: p.y + folga }));

test('T26 comp. 6 e 16: o selo no lugar padrao nao cobre o texto do carimbo', async (t) => {
  for (const formato of ['16:9', '9:16']) {
    for (const obra of OBRAS) {
      const antes = vermelhos(await desenhar(comCarimbo(obra, []), PARADO, formato)).length;
      for (const caso of SELOS) {
        await t.test(`${formato} ${obra} com ${caso.nome}`, async () => {
          const q = await desenhar(comCarimbo(obra, caso.selos), PARADO, formato);
          const caixas = caixasDosSelos(q, caso.cores);

          const carimbo = vermelhos(q);
          const encostados = carimbo.filter(perto(caixas, 2)).length;
          const aVista = carimbo.filter((p) => !perto(caixas, 2)(p)).length;

          assert.ok(antes > 40 && caixas.length === caso.selos.length, `carimbo ${antes}, selos ${caixas.length}`);
          assert.equal(encostados, 0, `${encostados} pontos do carimbo debaixo do selo ou encostados nele`);
          const escala = Math.sqrt(aVista / antes);
          assert.ok(escala >= caso.minimo - ERRO_DA_MEDIDA, `carimbo a vista com ${Math.round(escala * 100)}% do tamanho`);
        });
      }
    }
  }
});
