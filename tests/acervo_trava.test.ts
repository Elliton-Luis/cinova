// T14 "Corridas em par": processos reais ao mesmo tempo, trava de processo morto e nenhum .tmp.
import {
  ARQ_INDICE_ASSETS, DIR_ASSETS, PASTA_DADOS_TESTE, REPOSITORIO, cli, fichaDe, gravarIndice, imagem, itensDoIndice,
  musica, textoDoIndice, type Item,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { test } from 'node:test';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

// Itens sem arquivo: o índice grande alonga a leitura e a gravação, e a disputa aparece.
const ENCHIMENTO: Item[] = Array.from({ length: 3000 }, (_, n) => ({
  id: `cheio_${n}`, hash_sha1: `h${n}`, tipo: 'imagem', caminho_relativo: `assets/imagens/cheio_${n}.png`,
  origem: 'https://exemplo.invalid/obra', licenca: 'CC0', tags: [], adicionado_em: '2026-01-01T00:00:00.000Z',
  ficha: { titulo: 't', largura: 1, altura: 1 },
}));

function rodar(args: string[]): Promise<{ status: number | null; saida: string }> {
  const filho = spawn(process.execPath, args, { cwd: REPOSITORIO, env: ambienteDoFilho(), timeout: 60_000 });
  let saida = '';
  filho.stdout.on('data', (d) => (saida += d));
  filho.stderr.on('data', (d) => (saida += d));
  return new Promise((resolver) => filho.on('close', (status) => resolver({ status, saida })));
}

const anotar = (id: string, par: string) => rodar(['cabine/cli.ts', 'acervo', 'anotar', id, par]);

const sobras = () =>
  (readdirSync(PASTA_DADOS_TESTE, { recursive: true }) as string[]).filter((a) => /\.tmp/i.test(a));

async function todosDaoCerto(pedidos: ReturnType<typeof rodar>[]) {
  for (const r of await Promise.all(pedidos)) assert.equal(r.status, 0, r.saida);
}

test('T14 corrida em par: varios pares de anotar ao mesmo tempo nao perdem campo', async () => {
  const itens = [0, 1, 2, 3].map((n) => imagem(`par_${n}`));
  gravarIndice([...itens, ...ENCHIMENTO]);

  for (const campo of ['titulo', 'autor', 'foco']) {
    const valor = campo === 'foco' ? '0.3,0.7' : 'valor';
    await todosDaoCerto(itens.map((i) => anotar(i.id, `${campo}=${valor}`)));
  }
  // O mesmo item: dois processos, campos diferentes.
  await todosDaoCerto([anotar(itens[0].id, 'ano=1668'), anotar(itens[0].id, 'clima=calmo')]);

  for (const item of itens) {
    const f = fichaDe(item.id);
    assert.deepEqual([f.titulo, f.autor, f.foco], ['valor', 'valor', '0.3,0.7'], item.id);
  }
  assert.equal(String(fichaDe(itens[0].id).ano), '1668');
  assert.deepEqual([fichaDe(itens[0].id).clima].flat(), ['calmo']);
  assert.equal(itensDoIndice().length, 3004);
  assert.deepEqual(sobras(), []);
});

test('T14 corrida em par: anotar junto com medir nao perde campo nem medida', async () => {
  const fotos = [0, 1, 2].map((n) => imagem(`medir_${n}`));
  const faixas = [0, 1].map((n) => musica(`medir_faixa_${n}`));
  gravarIndice([...fotos, ...faixas, ...ENCHIMENTO]);
  const alvos = [...fotos, ...faixas];

  await todosDaoCerto([
    rodar(['cabine/cli.ts', 'acervo', 'medir']),
    ...alvos.map((i) => anotar(i.id, 'titulo=anotado')),
    ...alvos.map((i) => anotar(i.id, 'autor=alguem')),
  ]);

  for (const item of alvos) assert.deepEqual([fichaDe(item.id).titulo, fichaDe(item.id).autor], ['anotado', 'alguem'], item.id);
  for (const foto of fotos) assert.equal(Number(fichaDe(foto.id).largura), 64, foto.id);
  for (const faixa of faixas) assert.ok(Number(fichaDe(faixa.id).duracao_s) > 2, faixa.id);
  assert.deepEqual(sobras(), []);
});

test('T14 corrida em par: a entrada de um asset novo junto com anotar nao perde nada', async () => {
  const itens = [0, 1, 2].map((n) => imagem(`entrada_${n}`));
  gravarIndice([...itens, ...ENCHIMENTO]);
  const modulo = pathToFileURL(path.join(REPOSITORIO, 'engine', 'midia', 'acervo.ts')).href;
  const promover = [0, 1, 2].map((n) => {
    const pasta = path.join(PASTA_DADOS_TESTE, `projeto_${n}`);
    mkdirSync(pasta, { recursive: true });
    writeFileSync(path.join(pasta, 'novo.png'), `asset ${n}`);
    const asset = { id: `n${n}`, tipo: 'imagem', caminho_no_projeto: 'novo.png', origem: `web:obra ${n}`, tags: ['nova'], reutilizavel: true };
    return ['--input-type=module', '-e',
      `const m = await import(${JSON.stringify(modulo)}); await m.promoverAssetParaAcervo(${JSON.stringify(pasta)}, ${JSON.stringify(asset)});`];
  });

  await todosDaoCerto([...promover.map(rodar), ...itens.map((i) => anotar(i.id, 'titulo=anotado'))]);

  for (const item of itens) assert.equal(fichaDe(item.id).titulo, 'anotado', item.id);
  assert.equal(itensDoIndice().length, 3006);
  assert.deepEqual(sobras(), []);
});

// Morre sem limpar nada na hora de trocar o índice, como um processo derrubado com a trava na mão.
const MORTE_NA_GRAVACAO = `
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';
const morrer = (destino) => { if (String(destino).endsWith('indice.json')) process.kill(process.pid, 'SIGKILL'); };
const renameSync = fs.renameSync;
fs.renameSync = (de, para) => { morrer(para); return renameSync(de, para); };
const rename = fs.promises.rename;
fs.promises.rename = (de, para) => { morrer(para); return rename(de, para); };
syncBuiltinESMExports();
`;

test('T14 corrida em par: a trava de um processo morto nao bloqueia para sempre', async () => {
  const item = imagem('trava');
  gravarIndice([item]);
  const antes = textoDoIndice();
  const gancho = path.join(PASTA_DADOS_TESTE, 'morte.mjs');
  writeFileSync(gancho, MORTE_NA_GRAVACAO);

  const morto = await rodar([`--import=${pathToFileURL(gancho).href}`, 'cabine/cli.ts', 'acervo', 'anotar', item.id, 'titulo=perdido']);
  assert.notEqual(morto.status, 0, 'o processo devia morrer antes de trocar o índice');
  assert.equal(textoDoIndice(), antes);
  assert.ok(existsSync(ARQ_INDICE_ASSETS) && existsSync(DIR_ASSETS));
  const r = cli('acervo', 'anotar', item.id, 'titulo=depois');

  assert.equal(r.status, 0, r.saida);
  assert.equal(fichaDe(item.id).titulo, 'depois');
});
