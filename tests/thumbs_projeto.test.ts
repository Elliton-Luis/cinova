// T28 comp. 1, 12 e 16: o thumbs.txt do projeto, a pasta de saída, o estado que não muda e o `aprovar`.
import { PASTA_DADOS_TESTE, corLisa, jpgsDe, noAcervo, opcao, rodarCli } from './thumbs_de_teste.ts';
import { criar, ler, orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';

const obra = corLisa('escura', '0x181818');
const THUMBS = [
  opcao(1, 'cruza', `imagem="originais/imagens/capa.png" texto="Amém"`),
  opcao(2, 'carimbo', `imagem="${obra}" texto="Plano" carimbo="Fim"`),
  opcao(3, 'desmorona', `imagem="${obra}" texto="Lucro"`),
].join('\n');
const cenas = ['a', 'b', 'c'].map((id) => `== ${id} doc_abertura | corte 1s | titulo="Cena ${id}"`);

test('T28 comp. 1 e 12: gera em output/<perfil>/<id>_thumbs/ sem mudar o estado, e aprovar preserva o thumbs.txt', async () => {
  const m = await criar('Projeto das thumbs', cenas);
  const originais = path.join(pastaDe(m), 'originais', 'imagens');
  mkdirSync(originais, { recursive: true });
  copyFileSync(noAcervo(obra), path.join(originais, 'capa.png'));
  const arquivo = path.join(pastaDe(m), 'thumbs.txt');
  writeFileSync(arquivo, `${THUMBS}\n`);
  const antes = ler(m.id);

  const r = await rodarCli(['thumbs', m.id]);

  assert.equal(r.status, 0, r.saida);
  const saida = path.join(PASTA_DADOS_TESTE, 'output', 'documentario_escuro', `${m.id}_thumbs`);
  assert.deepEqual(jpgsDe(saida), ['folha.jpg', 'thumb_1.jpg', 'thumb_2.jpg', 'thumb_3.jpg']);
  const depois = ler(m.id);
  assert.deepEqual([depois.status, depois.qualidade], [antes.status, antes.qualidade]);

  // T28 comp. 16: com menos opções, as thumbs antigas do projeto saem; o resto da pasta fica.
  writeFileSync(path.join(saida, 'capa_manual.jpg'), 'da pessoa');
  writeFileSync(arquivo, `${THUMBS.split('\n')[0]}\n`);
  const deNovo = await rodarCli(['thumbs', m.id]);

  assert.equal(deNovo.status, 0, deNovo.saida);
  assert.deepEqual(jpgsDe(saida), ['capa_manual.jpg', 'folha.jpg', 'thumb_1.jpg']);
  writeFileSync(arquivo, `${THUMBS}\n`);

  await orquestrador.aprovarProjeto(m.id, { forcarAprovacao: true });

  assert.equal(ler(m.id).status, 'aprovado');
  assert.equal(readFileSync(arquivo, 'utf-8'), `${THUMBS}\n`);
  assert.deepEqual(jpgsDe(saida), ['capa_manual.jpg', 'folha.jpg', 'thumb_1.jpg'], 'aprovar apagou as thumbs');
});

test('T28 comp. 1: projeto sem thumbs.txt é recusado pelo nome do arquivo', async () => {
  const m = await criar('Sem thumbs', cenas);

  const r = await rodarCli(['thumbs', m.id]);

  assert.notEqual(r.status, 0, r.saida);
  assert.match(r.saida, /thumbs\.txt/);
});
