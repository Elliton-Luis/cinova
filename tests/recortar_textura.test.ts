// T50 item 9: o `_fundo.jpg` tem a textura da própria obra no lugar das figuras, e não um borrão. Sem navegador.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const [LARGURA, ALTURA, HORIZONTE, FOLGA] = [1920, 1080, 540, 8];
const IMAGENS = path.join(PASTA_DADOS_TESTE, 'assets', 'imagens');
type Figura = { x: number; y: number; l: number; a: number };

/** Céu azul de textura fraca e campo ocre de textura forte, com figuras vermelhas. Ruído de semente fixa. */
function gravarObra(nome: string, figuras: Figura[]): string {
  let semente = 7;
  const sortear = () => (semente = (semente * 48271) % 2147483647) / 2147483647 - 0.5;
  const pontos = Buffer.alloc(LARGURA * ALTURA * 3);
  for (let y = 0; y < ALTURA; y += 3) {
    for (let x = 0; x < LARGURA; x += 3) {
      const [cor, forca] = y < HORIZONTE ? [[90, 140, 210], 28] : [[150, 130, 60], 80];
      const ruido = sortear() * (forca as number);
      for (let dy = 0; dy < 3 && y + dy < ALTURA; dy++) {
        for (let dx = 0; dx < 3 && x + dx < LARGURA; dx++) {
          const dentro = figuras.some((f) => x + dx >= f.x && x + dx < f.x + f.l && y + dy >= f.y && y + dy < f.y + f.a);
          const cores = dentro ? [200, 25, 25] : (cor as number[]).map((c) => c + ruido);
          pontos.set(cores.map((c) => Math.round(c)), ((y + dy) * LARGURA + x + dx) * 3);
        }
      }
    }
  }
  const ppm = path.join(PASTA_DADOS_TESTE, `${nome}.ppm`);
  writeFileSync(ppm, Buffer.concat([Buffer.from(`P6\n${LARGURA} ${ALTURA}\n255\n`), pontos]));
  const obra = path.join(IMAGENS, `${nome}.png`);
  ffmpeg(['-i', ppm, obra]);
  return obra;
}

function ler(arquivo: string): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', arquivo, '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-'], { maxBuffer: 16 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  assert.equal(r.stdout.length, LARGURA * ALTURA * 3, 'o fundo mudou de tamanho');
  return r.stdout;
}

/** Cor média e textura (diferença média entre pontos a 3 px) de um retângulo. */
function medir(rgb: Buffer, { x, y, l, a }: Figura): { cor: number[]; textura: number } {
  const soma = [0, 0, 0];
  let diferencas = 0;
  for (let j = y; j < y + a; j++) {
    for (let i = x; i < x + l; i++) {
      const p = (j * LARGURA + i) * 3;
      for (let c = 0; c < 3; c++) soma[c] += rgb[p + c];
      diferencas += Math.abs(rgb[p + 1] - rgb[p + 10]) + Math.abs(rgb[p + 1] - rgb[p + 3 * LARGURA * 3 + 1]);
    }
  }
  return { cor: soma.map((v) => v / (l * a)), textura: diferencas / (2 * l * a) };
}

/** Recorta, com o contorno um pouco maior que cada figura, e devolve o fundo. */
function recortarFundo(nome: string, figuras: Figura[]): Buffer {
  const obra = gravarObra(nome, figuras);
  const contornos = figuras.map(({ x, y, l, a }) => {
    const [x0, x1] = [Math.max(0, x - FOLGA) / LARGURA, Math.min(LARGURA, x + l + FOLGA) / LARGURA];
    const [y0, y1] = [(y - FOLGA) / ALTURA, (y + a + FOLGA) / ALTURA];
    return `--figura=${x0},${y0};${x1},${y0};${x1},${y1};${x0},${y1}`;
  });
  const comeco = Date.now();
  const r = spawnSync(process.execPath, ['cabine/cli.ts', 'recortar', obra, ...contornos, `--saida=${nome}_feito`],
    { cwd: REPOSITORIO, env: process.env, encoding: 'utf-8', timeout: 90_000 });
  assert.equal(r.status, 0, r.stderr);
  assert.ok(Date.now() - comeco <= 60_000, `${(Date.now() - comeco) / 1000} s`);
  return ler(path.join(IMAGENS, `${nome}_feito_fundo.jpg`));
}

/** No lugar da figura, céu e campo têm a textura e a cor da faixa vizinha de mesma altura. */
function conferirFundo(fundo: Buffer, figura: Figura, vizinhoX: number): void {
  const faixas = [['ceu', figura.y + 10, HORIZONTE - 20], ['campo', HORIZONTE + 20, figura.y + figura.a - 10]] as const;
  for (const [nome, de, ate] of faixas) {
    const trecho = { x: figura.x + 6, y: de, l: figura.l - 12, a: ate - de };
    const [no, ao] = [medir(fundo, trecho), medir(fundo, { ...trecho, x: vizinhoX })];
    assert.ok(no.textura >= 0.6 * ao.textura, `${nome}: textura ${no.textura.toFixed(1)}, vizinha ${ao.textura.toFixed(1)}`);
    no.cor.forEach((v, c) => assert.ok(Math.abs(v - ao.cor[c]) <= 20, `${nome}: cor ${no.cor.map(Math.round)} e ${ao.cor.map(Math.round)}`));
  }
}

function conferirSemResto(fundo: Buffer): void {
  let resto = 0;
  for (let p = 0; p < fundo.length; p += 3) if (fundo[p] > 90 && fundo[p] > fundo[p + 1] * 1.5 && fundo[p] > fundo[p + 2] * 1.5) resto++;
  assert.ok(resto < 200, `${resto} pontos da figura no fundo`);
}

test('T50 item 9: no lugar de 2 figuras, ceu e campo tem textura, cor proxima e nenhum resto', () => {
  const figuras = [{ x: 420, y: 300, l: 240, a: 600 }, { x: 1260, y: 330, l: 220, a: 570 }];
  const fundo = recortarFundo('duas', figuras);

  conferirSemResto(fundo);
  conferirFundo(fundo, figuras[0], 120);
  conferirFundo(fundo, figuras[1], 1560);
});

test('T50 item 9: figura na largura toda recebe a textura do campo, e nao um borrao', () => {
  // Sem vizinho na mesma altura: a referência é o campo abaixo da figura.
  const figura = { x: 0, y: 660, l: LARGURA, a: 180 };
  const fundo = recortarFundo('larga', [figura]);
  const no = medir(fundo, { x: 10, y: figura.y + 10, l: LARGURA - 20, a: figura.a - 20 });
  const ao = medir(fundo, { x: 10, y: 900, l: LARGURA - 20, a: 160 });

  conferirSemResto(fundo);
  assert.ok(no.textura >= 0.6 * ao.textura, `textura ${no.textura.toFixed(1)}, campo ${ao.textura.toFixed(1)}`);
  no.cor.forEach((v, c) => assert.ok(Math.abs(v - ao.cor[c]) <= 20, `cor ${no.cor.map(Math.round)} e ${ao.cor.map(Math.round)}`));
});

test('T50 item 9: figura encostada na borda tambem recebe a textura, sem resto', () => {
  const figura = { x: 0, y: 300, l: 260, a: 600 };
  const fundo = recortarFundo('borda', [figura]);

  conferirSemResto(fundo);
  conferirFundo(fundo, figura, 420);
});
