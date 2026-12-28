// T14 comp. 5 e 6 e os "Nunca": medir e anotar.
import {
  ARQ_INDICE_ASSETS, DIR_ASSETS, PASTA_DADOS_TESTE, acervo, cli, fichaDe, gravarIndice, imagem, itensDoIndice,
  linhaDe, musica, textoDoIndice,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, linkSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const CAMPOS_DA_IMAGEM = ['titulo', 'autor', 'ano', 'ideias', 'clima', 'foco', 'largura', 'altura'];
const CAMPOS_DA_MUSICA = ['titulo', 'autor', 'clima', 'lufs', 'duracao_s'];

const semFicha = imagem('homero_rembrandt_1653');
const escrita = imagem('escrita', {
  ficha: { titulo: 'Título à mão', autor: 'Autora', ideias: ['tempo'], foco: '0.1,0.2', largura: 999 },
});
const faixa = musica('faixa');
const faixaEscrita = musica('faixa_escrita', { ficha: { titulo: 'Minha', lufs: -30, duracao_s: 99 } });
const originais = [semFicha, escrita, faixa, faixaEscrita];

function volumeDe(relativo: string): number {
  const r = spawnSync('ffmpeg', ['-nostats', '-i', path.join(PASTA_DADOS_TESTE, relativo), '-af', 'ebur128', '-f', 'null', '-'], { encoding: 'utf-8' });
  return Number(/I:\s*(-?[\d.]+) LUFS/.exec(r.stderr.slice(r.stderr.lastIndexOf('Summary:')))![1]);
}

test('T14 comp. 5: medir preenche o tamanho, o LUFS e a duracao que faltam', () => {
  gravarIndice(originais);

  acervo('medir');

  assert.equal(Number(fichaDe(semFicha.id).largura), 64);
  assert.equal(Number(fichaDe(semFicha.id).altura), 48);
  assert.equal(Number(fichaDe(escrita.id).altura), 48);
  assert.ok(Math.abs(Number(fichaDe(faixa.id).lufs) - volumeDe(faixa.caminho_relativo)) < 1, textoDoIndice());
  assert.ok(Math.abs(Number(fichaDe(faixa.id).duracao_s) - 3) < 0.2, textoDoIndice());
});

test('T14 comp. 5: medir nao toca no que ja estava escrito', () => {
  gravarIndice(originais);

  acervo('medir');

  const imagemEscrita = fichaDe(escrita.id);
  assert.equal(imagemEscrita.titulo, 'Título à mão');
  assert.equal(imagemEscrita.autor, 'Autora');
  assert.deepEqual(imagemEscrita.ideias, ['tempo']);
  assert.equal(imagemEscrita.foco, '0.1,0.2');
  assert.equal(imagemEscrita.largura, 999);
  assert.equal(fichaDe(faixaEscrita.id).lufs, -30);
  assert.equal(fichaDe(faixaEscrita.id).duracao_s, 99);
});

test('T14 Nunca 3: medir nao inventa autor, titulo nem ano', () => {
  gravarIndice(originais);

  acervo('medir');

  const ficha = fichaDe(semFicha.id);
  assert.ok(!ficha.titulo && !ficha.autor && !ficha.ano, JSON.stringify(ficha));
});

test('T14 Nunca 1: medir e anotar nao levam arquivo do usuario nem caminho absoluto ao indice', () => {
  gravarIndice(originais);
  const foto = path.join(PASTA_DADOS_TESTE, semFicha.caminho_relativo);
  copyFileSync(foto, path.join(PASTA_DADOS_TESTE, 'input', 'minha_foto_secreta.png'));
  copyFileSync(foto, path.join(DIR_ASSETS, 'imagens', 'solta_sem_indice.png'));

  acervo('medir');
  acervo('anotar', semFicha.id, 'titulo=Homero');

  const texto = textoDoIndice();
  assert.ok(!texto.includes('minha_foto_secreta') && !texto.includes('solta_sem_indice'), texto);
  assert.ok(!texto.includes(path.basename(PASTA_DADOS_TESTE)), texto);
  assert.deepEqual(itensDoIndice().map((i) => i.id), originais.map((i) => i.id));
});

test('T14 comp. 6: anotar grava so o campo pedido daquele item', () => {
  gravarIndice(originais);

  acervo('anotar', escrita.id, 'titulo=O Filósofo = Homero');

  assert.deepEqual(fichaDe(escrita.id), { ...escrita.ficha, titulo: 'O Filósofo = Homero' });
  assert.deepEqual(itensDoIndice().filter((i) => i.id !== escrita.id), originais.filter((i) => i.id !== escrita.id));
});

test('T14 comp. 2 e 6: anotar cria a ficha do item sem ficha e a listagem mostra o campo', () => {
  gravarIndice(originais);

  acervo('anotar', semFicha.id, 'autor=Rembrandt');
  acervo('anotar', semFicha.id, 'ideias=sabedoria');

  assert.equal(fichaDe(semFicha.id).autor, 'Rembrandt');
  assert.deepEqual([fichaDe(semFicha.id).ideias].flat(), ['sabedoria']);
  assert.ok(linhaDe(acervo('imagens', '--busca=sabedoria'), semFicha).includes('Rembrandt'));
});

test('T14 comp. 6: id que nao existe ou campo desconhecido da erro com a lista de campos e nao grava', async (t) => {
  const casos: [string, string, string, string[]][] = [
    ['id inexistente', 'id_sumido', 'titulo=x', ['titulo', 'autor', 'clima']],
    ['campo desconhecido', escrita.id, 'pintor=x', CAMPOS_DA_IMAGEM],
    ['campo do item fora da ficha', escrita.id, 'origem=x', CAMPOS_DA_IMAGEM],
    ['campo de musica em imagem', escrita.id, 'lufs=-10', CAMPOS_DA_IMAGEM],
    ['campo de imagem em musica', faixa.id, 'foco=0.5,0.5', CAMPOS_DA_MUSICA],
  ];
  for (const [nome, id, par, campos] of casos) {
    await t.test(nome, () => {
      gravarIndice(originais);
      const antes = textoDoIndice();

      const r = cli('acervo', 'anotar', id, par);

      assert.notEqual(r.status, 0, r.saida);
      for (const campo of campos) assert.ok(r.saida.includes(campo), `falta "${campo}":\n${r.saida}`);
      assert.equal(textoDoIndice(), antes);
    });
  }
});

test('T14 corrida em par: o arquivo troca por renomeacao e nao deixa sobra', () => {
  gravarIndice(originais);
  const antigo = path.join(PASTA_DADOS_TESTE, 'indice_antigo.json');
  linkSync(ARQ_INDICE_ASSETS, antigo);
  const antes = textoDoIndice();
  const arquivosAntes = readdirSync(DIR_ASSETS).sort();

  acervo('anotar', escrita.id, 'titulo=Novo');

  // Gravação no lugar mudaria também o outro nome do mesmo arquivo.
  assert.equal(readFileSync(antigo, 'utf-8'), antes);
  assert.equal(fichaDe(escrita.id).titulo, 'Novo');
  assert.deepEqual(readdirSync(DIR_ASSETS).sort(), arquivosAntes);
  writeFileSync(antigo, '');
});
