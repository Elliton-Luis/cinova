// T15 comp. 1 e 2: a tabela do plano, sem render e sem gravar, com tempo estimado ou real.
import {
  cli, conferirDuracaoTotal, criarProjeto, gravarRoteiro, inicioNaTabela, linhaDaCena, PASTA_DADOS_TESTE, retratar,
  rodarCli, type OpcoesDaCli,
} from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const SEM_RENDER: OpcoesDaCli = { dubles: ['plano_sem_render_duble.ts'] };
const FALA_LONGA = 'A moeda perdeu valor depressa e o mercado inteiro sentiu o golpe antes do almoço de abacaxi';
const CENAS = [
  '== abre_x ensaio_frase | 10s | texto="Juros altos"', FALA_LONGA,
  '== foto_y ensaio_imagem | 6s | imagem="torre.png" titulo="Torre"', 'Fala curta aqui',
];

function conferirTabela(saida: string): void {
  for (const coluna of [/tempo/i, /cena/i, /fala/i, /imagem/i, /texto/i, /recurso/i]) assert.match(saida, coluna);
  const abre = linhaDaCena(saida, 'abre_x');
  assert.ok(abre.includes(FALA_LONGA.slice(0, 45)), abre);
  assert.ok(!abre.includes('abacaxi'), `a fala passa de 60 caracteres: ${abre}`);
  assert.ok(abre.includes('Juros altos'), abre);
  const foto = linhaDaCena(saida, 'foto_y');
  for (const trecho of ['Fala curta aqui', 'torre', 'Torre']) assert.ok(foto.includes(trecho), foto);
  assert.equal(inicioNaTabela(saida, 'abre_x'), 0);
  assert.ok(inicioNaTabela(saida, 'foto_y') > 0, saida);
}

test('T15 comp. 1 e 2: plano de um roteiro.txt mostra a tabela estimada, sem render e sem gravar', async () => {
  const roteiro = gravarRoteiro('solto', CENAS);
  const antes = retratar(PASTA_DADOS_TESTE);

  const saida = await cli(['plano', roteiro], SEM_RENDER);

  conferirTabela(saida);
  assert.match(saida, /tempo estimado/i);
  assert.deepEqual(retratar(PASTA_DADOS_TESTE), antes);
});

test('T15 comp. 1 e 2: plano pelo id de um projeto sem audio nao grava nada no projeto', async () => {
  const projeto = await criarProjeto(gravarRoteiro('por_id', CENAS), 'externo');
  const antes = retratar(PASTA_DADOS_TESTE);

  const saida = await cli(['plano', projeto.id], SEM_RENDER);

  conferirTabela(saida);
  assert.match(saida, /tempo estimado/i);
  assert.deepEqual(retratar(PASTA_DADOS_TESTE), antes);
});

test('T15 comp. 1: plano de um dueto mostra as duas buscas de imagem', async () => {
  const roteiro = gravarRoteiro('dueto', [
    '== par_z ensaio_dueto | 9s | esq_busca_imagem="zebra" esq_texto="Quem confia" dir_busca_imagem="girafa" dir_texto="Quem repete"',
  ]);

  const linha = linhaDaCena(await cli(['plano', roteiro], SEM_RENDER), 'par_z');

  assert.ok(linha.includes('zebra'), linha);
  assert.ok(linha.includes('girafa'), linha);
});

test('T15 comp. 1: plano de um arquivo ou projeto inexistente falha e nao grava nada', async () => {
  const antes = retratar(PASTA_DADOS_TESTE);

  const r = await rodarCli(['plano', 'nao_existe_zz'], SEM_RENDER);

  assert.notEqual(r.status, 0, r.stdout);
  assert.match(r.stderr, /nao_existe_zz/);
  assert.deepEqual(retratar(PASTA_DADOS_TESTE), antes);
});

test('T15 comp. 2: com audio alinhado o tempo e o real e a tabela nao diz tempo estimado', async () => {
  const roteiro = gravarRoteiro('alinhado', [
    '== um_a ensaio_frase | | texto="Primeira"', 'um dois três quatro cinco seis sete oito nove dez onze doze',
    '== dois_b ensaio_frase | | texto="Segunda"', 'treze catorze quinze dezesseis',
  ], [], 'ensaio_escuro');
  const projeto = await criarProjeto(roteiro, 'externo');
  const audio = path.join(PASTA_DADOS_TESTE, 'voz_alinhada.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000', '-t', '22', '-ac', '2', audio]);
  await cli(['anexar-audio', projeto.id, audio]);
  await rodarCli(['previa', projeto.id], { dubles: ['remotion_duble.ts', 'idiomas_processos_duble.ts'] });
  const arqTimeline = path.join(projeto.pasta, 'intermediarios', 'timeline.json');
  assert.ok(existsSync(arqTimeline), 'a prévia não alinhou o áudio');
  const timeline = JSON.parse(readFileSync(arqTimeline, 'utf-8'));
  const inicioReal = timeline.cenas[1].inicio / 12;
  const antes = retratar(PASTA_DADOS_TESTE);

  const saida = await cli(['plano', projeto.id], SEM_RENDER);

  assert.doesNotMatch(saida, /tempo estimado/i);
  assert.ok(Math.abs(inicioNaTabela(saida, 'dois_b') - inicioReal) < 1, `real ${inicioReal} s:\n${saida}`);
  conferirDuracaoTotal(saida, 22);
  assert.deepEqual(retratar(PASTA_DADOS_TESTE), antes);
});
