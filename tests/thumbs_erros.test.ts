// T28 comp. 9 e "Nunca caminho de fora do projeto ou de assets/": recusas do thumbs.txt, sem gravar a thumb.
import { PASTA_DADOS_TESTE, corLisa, gerar, jpgsDe, noAcervo, opcao, rodarCli } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, existsSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';

const obra = corLisa('fundo', '0x202020');
const boa = opcao(1, 'cruza', `imagem="${obra}" texto="AMÉM"`);
const NUMERO_2 = /(op[cç][aã]o|thumb|==)[ _]*2\b/i;

const recusa = (segunda: string, ...esperado: RegExp[]) => recusaNoPerfil('ensaio_escuro', segunda, ...esperado);

async function recusaNoPerfil(perfil: string, segunda: string, ...esperado: RegExp[]): Promise<void> {
  const g = await gerar([boa, segunda], { perfil });

  assert.notEqual(g.status, 0, `devia recusar:\n${g.saida}`);
  assert.match(g.saida, NUMERO_2, 'o erro não diz o número da opção');
  for (const trecho of esperado) assert.match(g.saida, trecho);
  assert.equal(existsSync(g.jpg(2)), false, 'gravou a thumb recusada');
}
const da = (estilo: string, params: string) => opcao(2, estilo, params);

describe('T28 comp. 9: erros com o número da opção', { concurrency: true }, () => {
  test('estilo desconhecido lista só os disponíveis no perfil', async () => {
    const g = await gerar([boa, da('holofote', `imagem="${obra}" texto="Lucro"`)]);

    assert.notEqual(g.status, 0, g.saida);
    assert.match(g.saida, NUMERO_2);
    for (const estilo of [/risco/, /carimbo/, /desmorona/, /cruza/, /objeto/]) assert.match(g.saida, estilo);
    assert.doesNotMatch(g.saida, /\bpapel\b/, 'o ensaio_escuro não permite papel');
    assert.equal(existsSync(g.jpg(2)), false);
  });
  test('perfil sem o bloco thumb lista os seis estilos', async () => {
    const g = await gerar([boa, da('holofote', `imagem="${obra}" texto="Lucro"`)], { perfil: 'colagem_editorial' });

    assert.notEqual(g.status, 0, g.saida);
    for (const estilo of [/risco/, /carimbo/, /desmorona/, /cruza/, /papel/, /objeto/]) assert.match(g.saida, estilo);
  });
  test('estilo fora da lista do perfil: ensaio_escuro recusa papel e diz os disponíveis', async () => {
    await recusa(da('papel', `imagem="${obra}" texto="Lucro"`),
      /papel/, /risco/, /carimbo/, /desmorona/, /cruza/, /objeto/);
  });
  test('imagem que não existe', async () => {
    await recusa(da('cruza', 'imagem="assets/imagens/sumida.png" texto="Lucro"'), /sumida\.png/);
  });
  test('sem imagem', async () => recusa(da('cruza', 'texto="Lucro"'), /imagem/i));

  const FALTAM: [string, string, RegExp][] = [
    ['risco', 'risco="ciência" resposta="fé"', /texto/],
    ['risco', 'texto="Isso é" resposta="fé"', /risco/],
    ['risco', 'texto="Isso é" risco="ciência"', /resposta/],
    ['carimbo', 'texto="Plano"', /carimbo/],
    ['carimbo', 'carimbo="Fim"', /texto/],
    ['desmorona', 'chapeu="Ainda"', /texto/],
    ['cruza', 'texto=""', /texto/],
    ['papel', '', /texto/],
    ['objeto', 'texto="Papel"', /frase/],
  ];
  for (const [estilo, params, falta] of FALTAM) {
    test(`texto que falta: ${estilo} | ${params}`, async () => {
      const perfil = estilo === 'papel' ? 'colagem_editorial' : 'ensaio_escuro';
      await recusaNoPerfil(perfil, da(estilo, `imagem="${obra}" ${params}`), falta);
    });
  }

  test('texto com 25 caracteres é recusado', async () => {
    await recusa(da('cruza', `imagem="${obra}" texto="${'a'.repeat(25)}"`), /24/);
  });
  test('carimbo com 13 caracteres é recusado', async () => {
    await recusa(da('carimbo', `imagem="${obra}" texto="Plano" carimbo="${'a'.repeat(13)}"`), /12/);
  });
});

describe('T28 comp. 9: número de opção repetido ou fora de 1 a 3, e a barra nos 24', { concurrency: true }, () => {
  const CASOS: [string, number][] = [['repetido', 1], ['abaixo de 1', 0], ['acima de 3', 4]];
  for (const [caso, numero] of CASOS) {
    test(`número de opção ${caso} é erro`, async () => {
      const g = await gerar([boa, opcao(numero, 'cruza', `imagem="${obra}" texto="Lucro"`)]);

      assert.notEqual(g.status, 0, `devia recusar:\n${g.saida}`);
      assert.match(g.saida, new RegExp(`(op[cç][aã]o|thumb|==)[ _]*${numero}\\b`, 'i'), 'o erro não diz o número');
      assert.deepEqual(jpgsDe(g.pasta), [], 'gravou thumb');
    });
  }
  // 24 letras mais a barra: passa do limite porque o " / " conta.
  test('o " / " conta no limite de 24 caracteres', async () => {
    await recusa(da('carimbo', `imagem="${obra}" texto="${'a'.repeat(12)} / ${'a'.repeat(12)}" carimbo="Fim"`), /24/);
  });
});

describe('T28 Nunca: caminho de fora do projeto ou de assets/', { concurrency: true }, () => {
  const fora = noAcervo('fora.png');
  copyFileSync(noAcervo(obra), fora);
  copyFileSync(noAcervo(obra), noAcervo('output', 'fora.png'));
  const CAMINHOS = [
    fora.replaceAll('\\', '/'),
    'assets/imagens/../../fora.png',
    '../fora.png',
    'output/fora.png',
    'https://exemplo.invalid/obra.png',
    'data:image/png;base64,iVBORw0KGgo=',
  ];
  for (const caminho of CAMINHOS) {
    test(`imagem="${caminho.startsWith(PASTA_DADOS_TESTE.slice(0, 2)) ? '<absoluto>' : caminho}" é recusada`, async () => {
      await recusa(da('cruza', `imagem="${caminho}" texto="Lucro"`), /imagem/i);
    });
  }
});

describe('T28 comp. 2: recusas do comando', { concurrency: true }, () => {
  test('perfil que não existe', async () => {
    const g = await gerar([boa], { perfil: 'nao_existe' });

    assert.notEqual(g.status, 0, g.saida);
    assert.match(g.saida, /nao_existe/);
    assert.equal(existsSync(g.jpg(1)), false);
  });
  test('arquivo que não existe', async () => {
    const r = await rodarCli(['thumbs', `--arquivo=${path.join(PASTA_DADOS_TESTE, 'nada.txt')}`,
      `--saida=${noAcervo('saida_nada')}`, '--perfil=ensaio_escuro']);

    assert.notEqual(r.status, 0, r.saida);
    assert.match(r.saida, /nada\.txt/);
  });
  test('projeto que não existe', async () => {
    const r = await rodarCli(['thumbs', 'projeto_fantasma']);

    assert.notEqual(r.status, 0, r.saida);
    assert.match(r.saida, /projeto_fantasma/);
  });
});
