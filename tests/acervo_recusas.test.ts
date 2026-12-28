// T14 comp. 1, 3, 6 e os "Nunca": valores recusados, id na listagem e índice ilegível.
import {
  ARQ_INDICE_ASSETS, PASTA_DADOS_TESTE, acervo, cli, fichaDe, gravarIndice, imagem, linhaDe, textoDoIndice,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { promoverAssetParaAcervo } from '../engine/midia/acervo.ts';

const item = imagem('quadro');

function aceita(par: string): Record<string, unknown> {
  gravarIndice([item]);
  acervo('anotar', item.id, par);
  return fichaDe(item.id);
}

function recusa(par: string): void {
  gravarIndice([item]);
  const antes = textoDoIndice();

  const r = cli('acervo', 'anotar', item.id, par);

  assert.notEqual(r.status, 0, `aceitou ${par}:\n${r.saida}`);
  assert.equal(textoDoIndice(), antes);
}

test('T14 Nunca: titulo comum com barra ou ponto e aceito', async (t) => {
  for (const titulo of ['Adam / Eve', 'Adam/Eve', 'Retrato de 1665/1666', 'A lição do Dr. Tulp']) {
    await t.test(titulo, () => assert.equal(aceita(`titulo=${titulo}`).titulo, titulo));
  }
});

test('T14 Nunca: nome ou caminho de arquivo e recusado', async (t) => {
  const valores = [
    'IMG_1234.HEIC', 'scan.tif', 'ferias.mp4', 'foto.jpg', 'C:foto', 'C:\\Users\\ana\\foto',
    '/home/ana/foto', 'input/minha_foto', 'input\\minha_foto', 'usuario/foto',
  ];
  for (const valor of valores) await t.test(`titulo ${valor}`, () => recusa(`titulo=${valor}`));
  await t.test('autor IMG_1234.HEIC', () => recusa('autor=IMG_1234.HEIC'));
});

test('T14 comp. 1: foco de 0 a 1 entra, fora disso e erro', async (t) => {
  for (const foco of ['0,1', '1,0']) await t.test(`aceita ${foco}`, () => assert.equal(aceita(`foco=${foco}`).foco, foco));
  for (const foco of ['1.01,0.5', '0.5,1.01', '-0.1,0.5', '0.5,-0.1', '0.5', 'meio,0.5']) {
    await t.test(`recusa ${foco}`, () => recusa(`foco=${foco}`));
  }
});

test('T14 comp. 1: 4 ideias entram e 5 sao erro', () => {
  assert.deepEqual(aceita('ideias=um,dois,tres,quatro').ideias, ['um', 'dois', 'tres', 'quatro']);
  recusa('ideias=um,dois,tres,quatro,cinco');
});

test('T14 comp. 3: a listagem mostra o id', () => {
  gravarIndice([item]);

  assert.ok(linhaDe(acervo('imagens'), item).includes(item.id), acervo('imagens'));
});

test('T14 comp. 3: o anotar aceita o caminho no lugar do id', () => {
  gravarIndice([item]);

  acervo('anotar', item.caminho_relativo, 'titulo=Pelo caminho');

  assert.equal(fichaDe(item.id).titulo, 'Pelo caminho');
});

test('T14 comp. 6: caminho que nao existe e erro e nao grava', () => {
  gravarIndice([item]);
  const antes = textoDoIndice();

  const r = cli('acervo', 'anotar', 'assets/imagens/sumiu.png', 'titulo=x');

  assert.notEqual(r.status, 0, r.saida);
  assert.equal(textoDoIndice(), antes);
});

const ILEGIVEIS: [string, string][] = [['cortado', '{"versao":1,"itens":[{"id":'], ['vazio', '']];
const citaOIndice = (texto: string) => assert.match(texto.replace(/\\/g, '/'), /assets\/indice\.json/);

test('T14 Nunca: indice ilegivel da erro com o caminho e o arquivo nao muda', async (t) => {
  for (const [nome, conteudo] of ILEGIVEIS) {
    for (const args of [['anotar', item.id, 'titulo=x'], ['medir']]) {
      await t.test(`${args[0]} ${nome}`, () => {
        writeFileSync(ARQ_INDICE_ASSETS, conteudo);

        const r = cli('acervo', ...args);

        assert.equal(readFileSync(ARQ_INDICE_ASSETS, 'utf-8'), conteudo);
        assert.notEqual(r.status, 0, r.saida);
        citaOIndice(r.saida);
      });
    }
  }
});

test('T14 Nunca: a entrada de um asset novo nao grava por cima de indice ilegivel', async () => {
  const [, conteudo] = ILEGIVEIS[0];
  writeFileSync(ARQ_INDICE_ASSETS, conteudo);
  const pasta = path.join(PASTA_DADOS_TESTE, 'projeto_promocao');
  mkdirSync(pasta, { recursive: true });
  writeFileSync(path.join(pasta, 'novo.png'), 'asset');

  await assert.rejects(
    async () => promoverAssetParaAcervo(pasta, {
      id: 'n', tipo: 'imagem', caminho_no_projeto: 'novo.png', origem: 'web:obra', tags: [], reutilizavel: true,
    }),
    (erro: Error) => (citaOIndice(erro.message), true),
  );
  assert.equal(readFileSync(ARQ_INDICE_ASSETS, 'utf-8'), conteudo);
});
