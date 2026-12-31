// T26 comp. 16: a cena cuja busca não achou imagem é uma cena sem obra.
import { fala, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { desenhar, gravarPrint, prepararQuadrosComSelos } from './ensaio_selos_quadro_de_teste.ts';
import { repetirSeDiferem } from './repetir_quadro_de_teste.ts';
import { caixaDoSelo, tinta } from './ensaio_selos_tamanho_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const PARADO = 200;
const ERRO_DA_MEDIDA = 0.03;
const largo = gravarPrint('largo_da_busca', 1600, 500);
const falas = fala('veja agora');
const SELO = `imagem="${largo}" quando="veja"`;
const cena = (tipo: string, params: string, selos: string[]): CenaDeSelo => ({ tipo, params, selos, falas });

prepararQuadrosComSelos([cena('ensaio_frase', 'texto="Ideia"', [SELO])]);

const pontosDiferentes = (a: Buffer, b: Buffer) => a.reduce((n, v, i) => n + (Math.abs(v - b[i]) > 8 ? 1 : 0), 0);

test('T26 comp. 16: cena com busca_imagem sem imagem conta como cena sem obra', async (t) => {
  const TIPOS: [string, string][] = [
    ['ensaio_imagem_texto', 'titulo="Quem duvida aprende" texto="Perguntar de novo muda tudo"'],
    ['ensaio_imagem', 'titulo="Quem duvida aprende"'],
    ['ensaio_frase', 'texto="Quem duvida aprende a pensar"'],
  ];
  for (const formato of ['16:9', '9:16']) {
    for (const [tipo, params] of TIPOS) {
      await t.test(`${formato} ${tipo}`, async () => {
        const buscando = `${params} busca_imagem="antique engraving"`;
        const sem = tinta(await desenhar(cena(tipo, buscando, []), PARADO, formato), []);
        const comBusca = await desenhar(cena(tipo, buscando, [SELO]), PARADO, formato);
        const semBusca = await desenhar(cena(tipo, params, [SELO]), PARADO, formato);
        const selo = caixaDoSelo(comBusca, comBusca.pontos('magenta'));

        const escala = Math.sqrt(tinta(comBusca, [selo]) / sem);
        assert.ok(escala >= 0.75 - ERRO_DA_MEDIDA, `texto a vista com ${Math.round(escala * 100)}% do tamanho`);
        const [x, y] = await repetirSeDiferem(comBusca, semBusca, (p, q) => pontosDiferentes(p.rgb, q.rgb) > 0);
        assert.equal(pontosDiferentes(x.rgb, y.rgb), 0, 'difere da cena sem obra nenhuma');
      });
    }
  }
});
