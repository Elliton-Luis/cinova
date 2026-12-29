// T39 comp. 4, 6, 7, 8 e "Nunca": sem navegador, com o Remotion trocado por um dublê.
import { REPOSITORIO, ffmpeg, iguais, jpgsDe, noAcervo, rodarCli } from './thumbs_de_teste.ts';
import { VERDE, criarRaiz, gerarNaRaiz, gerarOkNaRaiz, linha, liso, type Raiz } from './thumbs_selo_de_teste.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';

const quadro = noAcervo('quadro_fixo.jpg');
ffmpeg(['-f', 'lavfi', '-i', liso('0x808080', '1280x720'), '-frames:v', '1', quadro]);
const PROIBIDO = 'plano_sem_render_duble.ts';
const obraEm = (raiz: Raiz) => raiz.obra('obra', liso('0x808080', '1280x720'));

async function semSelo(raiz: Raiz) {
  const g = await gerarOkNaRaiz(raiz, [linha(1, obraEm(raiz))], 'thumbs_selo_sem_render_duble.ts', { HS_QUADRO_FIXO: quadro });
  assert.ok(iguais(g.jpg(1), quadro), 'a thumb mudou depois do render');
}

async function recusa(raiz: Raiz, extra: string, ...esperado: RegExp[]) {
  const obra = obraEm(raiz);

  const g = await gerarNaRaiz(raiz, [linha(1, obra), linha(2, obra, extra)], PROIBIDO);

  assert.notEqual(g.status, 0, `devia recusar:\n${g.saida}`);
  assert.doesNotMatch(g.saida, /chamou o Remotion/, 'o erro só veio no render');
  for (const trecho of esperado) assert.match(g.saida, trecho);
  assert.deepEqual(jpgsDe(g.pasta), [], 'gravou thumb');
}

describe('T39 comp. 6: sem selo, a thumb é o quadro do render, byte a byte', { concurrency: true }, () => {
  test('sem a pasta canal/', async () => semSelo(criarRaiz()));
  test('pasta vazia', async () => semSelo(criarRaiz({})));
  test('pasta sem nenhum .png', async () => {
    const raiz = criarRaiz({});
    writeFileSync(path.join(raiz.selos, 'leia.txt'), 'nada');
    writeFileSync(path.join(raiz.selos, 'selo.jpg'), readFileSync(quadro));
    await semSelo(raiz);
  });
});

describe('T39 comp. 4 e 7: recusas antes do render', { concurrency: true }, () => {
  const bom = { 'a_bom.png': liso(VERDE) };

  test('comp. 4: selo com outro valor é erro, com o valor aceito e o número da opção', async () => {
    await recusa(criarRaiz(bom), 'selo=talvez', /(op[cç][aã]o|thumb|==)[ _]*2\b/i, /selo="?talvez/, /\bnao\b/);
  });

  test('comp. 7: PNG estragado é erro com o nome do arquivo', async () => {
    const raiz = criarRaiz(bom);
    writeFileSync(path.join(raiz.selos, 'quebrado.png'), 'isto não é um PNG');
    await recusa(raiz, '', /quebrado\.png/);
  });

  test('comp. 7: PNG cortado no meio é erro com o nome do arquivo', async () => {
    const raiz = criarRaiz(bom);
    writeFileSync(path.join(raiz.selos, 'cortado.png'), readFileSync(path.join(raiz.selos, 'a_bom.png')).subarray(0, 40));
    await recusa(raiz, '', /cortado\.png/);
  });

  test('comp. 7: PNG com 1 px a mais de largura é erro com o nome do arquivo', async () => {
    await recusa(criarRaiz({ ...bom, 'largo.png': liso(VERDE, '101x100') }), '', /largo\.png/, /quadrad/i);
  });
});

test('T39 comp. 8: `referencia thumbs` mostra selo=nao', async () => {
  const r = await rodarCli(['referencia', 'thumbs']);

  assert.equal(r.status, 0, r.saida);
  assert.match(r.saida, /selo=nao/);
});

const ler = (...partes: string[]) => readFileSync(path.join(REPOSITORIO, ...partes), 'utf-8');

test('T39 comp. 8: o GUIA.md explica o repositório privado em canal/ e o selo', () => {
  const guia = ler('GUIA.md');

  assert.match(guia, /git clone \S.*\bcanal\b/);
  assert.match(guia, /reposit[oó]rio privado/i);
  assert.match(guia, /selo_da_thumb/);
  assert.match(guia, /\.png/i);
  assert.match(guia, /quadrad/i);
  assert.match(guia, /selo=nao/);
  assert.match(guia, /reposit[oó]rio p[uú]blico nunca (a )?recebe/i);
  assert.doesNotMatch(guia, /fica só no computador dela/);
});

test('T39 Nunca: canal/ está no .gitignore', () => {
  assert.match(ler('.gitignore'), /^\/?canal\/?\r?$/m);
});

const arquivosDe = (pasta: string): string[] =>
  readdirSync(path.join(REPOSITORIO, pasta), { recursive: true, withFileTypes: true })
    .filter((e) => e.isFile())
    .map((e) => path.join(e.parentPath, e.name));

// Sem lista de nomes reais (nem o resumo deles): o público não leva imagem de marca, e o exemplo de canal é fictício.
test('T39 Nunca: engine/ sem imagem, e os guias só com o nome de canal fictício', () => {
  const imagens = arquivosDe('engine').filter((arquivo) => /\.(png|jpe?g|webp|gif|svg)$/i.test(arquivo));
  const exemplos = [ler('docs', 'guia_agente.md'), ler('GUIA.md')]
    .flatMap((texto) => [...texto.matchAll(/(?:`|^)canal:[ \t]*([^`\r\n]*)/gm)].map((achado) => achado[1].trim()));

  assert.deepEqual(imagens, []);
  assert.deepEqual([...new Set(exemplos)], ['Nome']);
});
