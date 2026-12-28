// T14 comp. 7 e Nunca 2: os usos saem dos roteiros dos 5 projetos mais recentes.
import {
  acervo, apagarProjetos, arquivosDoAcervo, cenaComImagem, criarVideo, gravarIndice, imagem, musica,
  textoDoIndice, usosDe,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { rmSync, writeFileSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';

const alvo = imagem('alvo');
const outra = imagem('outra');
const esquerda = imagem('esquerda');
const direita = imagem('direita');
const faixa = musica('faixa');
gravarIndice([alvo, outra, esquerda, direita, faixa]);

beforeEach(apagarProjetos);

const video = (titulo: string, ...cenas: string[]) => ({ titulo, cenas });

test('T14 comp. 7: a mesma imagem em varias cenas de um projeto conta uma vez', () => {
  criarVideo({ ...video('Um', cenaComImagem('a', alvo), cenaComImagem('b', alvo)), musica: faixa }, 1);
  criarVideo(video('Dois', cenaComImagem('a', alvo)), 2);

  const saida = acervo();

  assert.equal(usosDe(saida, alvo), 2);
  assert.equal(usosDe(saida, faixa), 1);
  assert.equal(usosDe(saida, outra), 0);
});

test('T14 comp. 7: conta as duas imagens da cena de dueto', () => {
  criarVideo(video('Dueto', `== a ensaio_dueto | 2s | esq_imagem="${esquerda.caminho_relativo}" dir_imagem="${direita.caminho_relativo}"`), 1);

  const saida = acervo('imagens');

  assert.equal(usosDe(saida, esquerda), 1);
  assert.equal(usosDe(saida, direita), 1);
});

test('T14 comp. 7: o quinto projeto mais recente conta e o sexto nao', () => {
  criarVideo(video('Sexto', cenaComImagem('a', alvo)), 1);
  criarVideo(video('Quinto', cenaComImagem('a', outra)), 2);
  for (const dia of [3, 4, 5, 6]) criarVideo(video(`Recente ${dia}`, cenaComImagem('a', esquerda)), dia);

  const saida = acervo('imagens');

  assert.equal(usosDe(saida, alvo), 0);
  assert.equal(usosDe(saida, outra), 1);
  assert.equal(usosDe(saida, esquerda), 4);
});

test('T14 comp. 7: projeto sem roteiro.txt nao conta', () => {
  const semRoteiro = criarVideo(video('Sem roteiro', cenaComImagem('a', alvo)), 2);
  criarVideo(video('Com roteiro', cenaComImagem('a', alvo)), 1);
  rmSync(semRoteiro.roteiro);

  assert.equal(usosDe(acervo('imagens'), alvo), 1);
});

test('T14 Nunca 2: o uso e calculado na hora e nada dele fica gravado no acervo', () => {
  const criado = criarVideo(video('Hora', cenaComImagem('a', alvo)), 1);
  const indiceAntes = textoDoIndice();
  const arquivosAntes = arquivosDoAcervo();
  assert.equal(usosDe(acervo('imagens'), alvo), 1);

  writeFileSync(criado.roteiro, readFileSync(criado.roteiro, 'utf-8').replaceAll(alvo.caminho_relativo, outra.caminho_relativo));
  const saida = acervo('imagens');

  assert.equal(usosDe(saida, alvo), 0);
  assert.equal(usosDe(saida, outra), 1);
  assert.equal(textoDoIndice(), indiceAntes);
  assert.deepEqual(arquivosDoAcervo(), arquivosAntes);
});
