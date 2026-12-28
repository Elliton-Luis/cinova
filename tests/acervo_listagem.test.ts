// T14 comp. 2, 3 e 4: a listagem e a busca do acervo.
import { acervo, arquivoDeRoteiro, cenaComImagem, cli, gravarIndice, imagem, linhaDe, musica, textoDoVideo, usosDe } from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const comFicha = imagem('quadro_um', {
  tags: ['ciência', 'atomo'],
  ficha: {
    titulo: 'A Ressurreição', autor: 'José de Ribera', ano: 1668,
    ideias: ['Solidão', 'memória'], clima: ['Sombrio'], foco: '0.25,0.75', largura: 1920, altura: 1080,
  },
});
const semFicha = imagem('quadro_dois', { tags: ['farol'] });
const faixa = musica('faixa_um', {
  ficha: { titulo: 'Ária', autor: 'Bach', clima: ['serena'], lufs: -23.4, duracao_s: 3 },
});
gravarIndice([comFicha, semFicha, faixa]);

test('T14 comp. 3: a linha da imagem traz caminho, autor, titulo, ideias, clima, foco, tamanho e usos', () => {
  const linha = linhaDe(acervo('imagens'), comFicha);

  for (const trecho of ['A Ressurreição', 'José de Ribera', 'Solidão', 'memória', 'Sombrio']) {
    assert.ok(linha.includes(trecho), `falta "${trecho}": ${linha}`);
  }
  assert.match(linha, /0\.25\s*,\s*0\.75/);
  assert.match(linha, /1920\s*[x×]\s*1080/);
  assert.equal(usosDe(linha, comFicha), 0);
});

test('T14 comp. 3: a linha da musica traz o volume medido em LUFS', () => {
  const linha = linhaDe(acervo('musicas'), faixa);

  assert.ok(linha.includes('Bach') && linha.includes('Ária') && linha.includes('serena'), linha);
  assert.match(linha, /-23[.,]4/);
  assert.match(linha, /LUFS/i);
  assert.equal(usosDe(linha, faixa), 0);
});

test('T14 comp. 3: imagens e musicas filtram o tipo, e sem tipo saem os dois', () => {
  const imagens = acervo('imagens');
  const musicas = acervo('musicas');
  const tudo = acervo();

  assert.ok(!imagens.includes(faixa.caminho_relativo), imagens);
  assert.ok(!musicas.includes(comFicha.caminho_relativo), musicas);
  linhaDe(tudo, comFicha);
  linhaDe(tudo, faixa);
});

test('T14 comp. 2: item sem ficha sai na listagem e na busca por tag', () => {
  linhaDe(acervo('imagens'), semFicha);
  linhaDe(acervo('imagens', '--busca=farol'), semFicha);
});

test('T14 comp. 2: validar aceita o roteiro que usa imagem sem ficha', () => {
  const roteiro = arquivoDeRoteiro(textoDoVideo({ titulo: 'Sem ficha', cenas: [cenaComImagem('a', semFicha)] }));

  const r = cli('roteiro', 'validar', roteiro);

  assert.equal(r.status, 0, r.saida);
});

test('T14 comp. 4: a busca ignora maiuscula e acento em titulo, autor, ideias, clima e tags', async (t) => {
  const casos: [string, string][] = [
    ['titulo', 'ressurreicao'], ['autor', 'JOSE'], ['ideias', 'solidao'],
    ['clima', 'SOMBRIO'], ['tags', 'Ciencia'], ['busca com acento', 'átomo'],
  ];
  for (const [campo, termo] of casos) {
    await t.test(campo, () => {
      const saida = acervo('imagens', `--busca=${termo}`);

      linhaDe(saida, comFicha);
      assert.ok(!saida.includes(semFicha.caminho_relativo), saida);
    });
  }
});

test('T14 comp. 4: busca sem resultado mostra a frase exata e nenhum item', () => {
  const r = cli('acervo', 'imagens', '--busca=dromedario');

  assert.ok(r.saida.includes('Nada no acervo para "dromedario". Use busca_imagem no roteiro.'), r.saida);
  assert.ok(!r.saida.includes('assets/'), r.saida);
});

const palavraCurta = imagem('quadro_tres', { tags: ['navio_negreiro'], ficha: { titulo: 'A fé e o mar', clima: ['calmo'] } });
const palavraLonga = imagem('quadro_quatro', { ficha: { titulo: 'Ferro na marinha', ideias: ['festa'] } });

test('T14 comp. 4: o termo casa com o comeco da palavra, e o de ate 3 letras so com a palavra inteira', async (t) => {
  // termo, quem deve sair
  const casos: [string, string, (typeof palavraCurta)[]][] = [
    ['2 letras so a palavra inteira', 'fé', [palavraCurta]],
    ['3 letras so a palavra inteira', 'mar', [palavraCurta]],
    ['3 letras nao casam com o comeco', 'fer', []],
    ['4 letras casam com o comeco', 'mari', [palavraLonga]],
    ['meio da palavra nao casa', 'rinha', []],
    ['segunda parte da tag com _', 'negreiro', [palavraCurta]],
    ['comeco da segunda parte da tag', 'negr', [palavraCurta]],
  ];
  for (const [nome, termo, esperados] of casos) {
    await t.test(nome, () => {
      gravarIndice([palavraCurta, palavraLonga]);

      const saida = acervo('imagens', `--busca=${termo}`);

      const sairam = [palavraCurta, palavraLonga].filter((i) => saida.includes(i.caminho_relativo));
      assert.deepEqual(sairam.map((i) => i.id), esperados.map((i) => i.id), saida);
    });
  }
});
