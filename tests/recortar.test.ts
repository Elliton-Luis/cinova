// T48 comp. 13 e 26: `cli -- recortar` grava o recorte com transparência e o fundo sem a figura.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const IMAGENS = path.join(PASTA_DADOS_TESTE, 'assets', 'imagens');
const INDICE = path.join(PASTA_DADOS_TESTE, 'assets', 'indice.json');
const OBRA = path.join(IMAGENS, 'obra.jpg');
const ORIGEM = 'https://commons.wikimedia.org/wiki/File:Obra_de_teste.jpg';
const FIGURA = '--figura=0.19,0.27;0.36,0.27;0.36,0.83;0.19,0.83';
const OUTRA = '--figura=0.69,0.27;0.86,0.27;0.86,0.83;0.69,0.83';

before(() => {
  // Duas figuras vermelhas sobre um céu azul, em 1920 px.
  ffmpeg(['-f', 'lavfi', '-i', 'color=0x3060c0:s=1920x1080', '-vf',
    'drawbox=x=384:y=324:w=288:h=540:color=0xd01010:t=fill,drawbox=x=1344:y=324:w=288:h=540:color=0xd01010:t=fill',
    '-frames:v', '1', OBRA]);
  writeFileSync(INDICE, JSON.stringify({ versao: 1, itens: [{ id: 'imagens_obra', tipo: 'imagem',
    caminho_relativo: 'assets/imagens/obra.jpg', origem: ORIGEM, licenca: 'CC0', tags: [] }] }));
});

const recortar = (args: string[]) => spawnSync(process.execPath, ['cabine/cli.ts', 'recortar', ...args],
  { cwd: REPOSITORIO, env: process.env, encoding: 'utf-8', timeout: 90_000 });

/** O ponto (fração da imagem) e o tamanho de uma imagem. */
function pontos(arquivo: string): { tamanho: string; em: (x: number, y: number) => number[] } {
  const tamanho = spawnSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', arquivo],
    { encoding: 'utf-8' }).stdout.trim();
  const [l, a] = tamanho.split(',').map(Number);
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], { maxBuffer: 16 * 1024 * 1024 });
  return { tamanho, em: (x, y) => { const i = (Math.floor(y * a) * l + Math.floor(x * l)) * 4; return [...r.stdout.subarray(i, i + 4)]; } };
}

test('T48 comp. 13: grava o recorte transparente e o fundo sem as figuras, com a origem da obra, em ate 60 s', () => {
  const comeco = Date.now();
  const r = recortar([OBRA, FIGURA, OUTRA, '--saida=estatua']);

  assert.equal(r.status, 0, r.stderr);
  assert.ok(Date.now() - comeco < 60_000);
  const recorte = pontos(path.join(IMAGENS, 'estatua_recorte.png'));
  const fundo = pontos(path.join(IMAGENS, 'estatua_fundo.jpg'));
  assert.deepEqual([recorte.tamanho, fundo.tamanho], ['1920,1080', '1920,1080']);
  for (const x of [0.27, 0.77]) {
    assert.ok(recorte.em(x, 0.55)[3] > 240, `figura em ${x} transparente`);
    const [vermelho, , azul] = fundo.em(x, 0.55);
    assert.ok(azul > vermelho, `a figura continua no fundo em ${x}: ${fundo.em(x, 0.55)}`);
  }
  assert.equal(recorte.em(0.52, 0.55)[3], 0);
  assert.equal(recorte.em(0.02, 0.02)[3], 0);
  const { itens } = JSON.parse(readFileSync(INDICE, 'utf-8'));
  for (const nome of ['estatua_recorte.png', 'estatua_fundo.jpg']) {
    const item = itens.find((i: { caminho_relativo: string }) => i.caminho_relativo === `assets/imagens/${nome}`);
    assert.deepEqual([item?.origem, item?.licenca], [ORIGEM, 'CC0'], nome);
  }
});

for (const [nome, contorno, motivo] of [
  ['2 pontos', '--figura=0.2,0.2;0.4,0.4', /3|tr[eê]s/],
  ['ponto fora da imagem', '--figura=0.2,0.2;1.2,0.2;0.4,0.8', /fora/i],
  ['ponto negativo', '--figura=-0.1,0.2;0.4,0.2;0.4,0.8', /fora/i],
] as const) {
  test(`T48 comp. 13: contorno com ${nome} e erro claro e nada e gravado`, () => {
    const [arquivos, indice] = [readdirSync(IMAGENS), readFileSync(INDICE, 'utf-8')];
    const r = recortar([OBRA, contorno, '--saida=torta']);

    assert.notEqual(r.status, 0);
    assert.match(r.stderr, motivo);
    assert.doesNotMatch(r.stderr, /Traceback/);
    assert.deepEqual([readdirSync(IMAGENS), readFileSync(INDICE, 'utf-8')], [arquivos, indice]);
  });
}

test('T48: o OpenCV entra no requirements.txt', () => {
  assert.match(readFileSync(path.join(REPOSITORIO, 'requirements.txt'), 'utf-8'), /^opencv/im);
});

const retrato = (): [string, string][] => [
  ...readdirSync(IMAGENS).map((n): [string, string] => [n, readFileSync(path.join(IMAGENS, n)).toString('base64')]),
  ['indice', readFileSync(INDICE, 'utf-8')],
];

function conferirRecusa(args: string[]): void {
  const antes = retrato();
  const r = recortar(args);

  assert.notEqual(r.status, 0, 'o comando aceitou');
  assert.match(r.stderr, /existe|origem|sobrescrev/i);
  assert.deepEqual(retrato(), antes);
}

test('T48 comp. 26: destino feito pelo comando so e trocado com --sobrescrever', () => {
  assert.equal(recortar([OBRA, FIGURA, '--saida=repetida']).status, 0);
  const primeiro = readFileSync(path.join(IMAGENS, 'repetida_recorte.png'));

  conferirRecusa([OBRA, OUTRA, '--saida=repetida']);
  const r = recortar([OBRA, OUTRA, '--saida=repetida', '--sobrescrever']);

  assert.equal(r.status, 0, r.stderr);
  assert.ok(!primeiro.equals(readFileSync(path.join(IMAGENS, 'repetida_recorte.png'))), 'o recorte nao mudou');
});

for (const arquivo of ['alheia_recorte.png', 'alheia_fundo.jpg']) {
  test(`T48 comp. 26: ${arquivo} que o comando nao fez fica intacto, mesmo com --sobrescrever`, () => {
    const nome = arquivo.replace(/_(recorte|fundo)\..*/, `_${arquivo.includes('recorte') ? 'r' : 'f'}`);
    writeFileSync(path.join(IMAGENS, arquivo.replace('alheia', nome)), 'arquivo do usuario');

    conferirRecusa([OBRA, FIGURA, `--saida=${nome}`]);
    conferirRecusa([OBRA, FIGURA, `--saida=${nome}`, '--sobrescrever']);
  });
}

test('T48 comp. 26: destino igual a imagem de origem e recusado, mesmo com --sobrescrever', () => {
  const origem = path.join(IMAGENS, 'mesma_fundo.jpg');
  copyFileSync(OBRA, origem);

  conferirRecusa([origem, FIGURA, '--saida=mesma']);
  conferirRecusa([origem, FIGURA, '--saida=mesma', '--sobrescrever']);
});
