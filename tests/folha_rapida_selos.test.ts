// T15 comp. 6: os selos na folha. Áudio externo alinhado, para o selo sair antes do fim da cena.
import { cli, criarProjeto, gravarRoteiro, PASTA_DADOS_TESTE, rodarCli, type Projeto } from './plano_de_teste.ts';
import { comDuble, FOLHA } from './folha_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { before, test } from 'node:test';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { lerPixels } from './quadro_de_teste.ts';

const FALA = 'um dois tres quatro cinco seis sete oito nove dez';
const selo = (quando: string, ate: string, lugar: string): string =>
  `@ selo imagem="assets/selos/print.png" quando="${quando}" ate="${ate}" lugar=${lugar}`;
const cena = (id: string, selos: string[]): string[] =>
  [`== ${id} ensaio_frase | | texto="Oito nove"`, ...selos, FALA];

let projeto: Projeto;
let timeline: TimelineProjeto;

before(async () => {
  const print = path.join(PASTA_DADOS_TESTE, 'assets', 'selos', 'print.png');
  mkdirSync(path.dirname(print), { recursive: true });
  ffmpeg(['-f', 'lavfi', '-i', 'color=0xFF00FF:s=800x500', '-frames:v', '1', print]);
  projeto = await criarProjeto(gravarRoteiro('selos', [
    ...cena('um_selo', [selo('um', 'tres', 'direita')]),
    ...cena('seq_zz', [selo('um', 'tres', 'direita'), selo('cinco', 'sete', 'direita')]),
    ...cena('lado_ww', [selo('um', 'tres', 'direita'), selo('cinco', 'sete', 'alto_esquerda')]),
  ]), 'externo');
  const audio = path.join(PASTA_DADOS_TESTE, 'voz_dos_selos.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=frequency=220:sample_rate=48000', '-t', '18', '-ac', '2', audio]);
  await cli(['anexar-audio', projeto.id, audio]);
  await rodarCli(['previa', projeto.id], { dubles: ['remotion_duble.ts', 'idiomas_processos_duble.ts'] });
  timeline = JSON.parse(readFileSync(path.join(projeto.pasta, 'intermediarios', 'timeline.json'), 'utf-8'));
});

test('T15 comp. 6: o selo que ja saiu no video aparece na folha', async () => {
  const [alvo] = timeline.cenas;
  const fala = timeline.falas[0];
  const entraNove = fala.inicio - alvo.inicio + fala.palavras![8]![0];
  assert.ok(alvo.selos![0].sai <= entraNove, `preparo: o selo sai no ${alvo.selos![0].sai}, "nove" entra no ${entraNove}`);

  await cli(['conferir', projeto.id, '--folha', '--cenas=um_selo'], { dubles: ['idiomas_processos_duble.ts'] });

  const rgb = lerPixels(readFileSync(path.join(projeto.pasta, FOLHA)));
  let magenta = 0;
  for (let i = 0; i < rgb.length; i += 3) magenta += Number(rgb[i] > 180 && rgb[i + 1] < 80 && rgb[i + 2] > 180);
  assert.ok(magenta / (rgb.length / 3) > 0.005, `o selo não está na folha: ${magenta} pontos da cor dele`);
});

test('T15 comp. 6: dois selos em sequencia no mesmo lugar geram o aviso com o nome da cena', async () => {
  const [primeiro, segundo] = timeline.cenas[1].selos!;
  assert.ok(primeiro.sai <= segundo.entra, 'preparo: os selos deviam vir um depois do outro');

  const r = await comDuble(['conferir', projeto.id, '--folha'], ['idiomas_processos_duble.ts']);

  assert.equal(r.status, 0, r.stderr);
  const avisos = `${r.stdout}\n${r.stderr}`.split('\n').filter((l) => /\bselos?\b/i.test(l)).join('\n');
  assert.match(avisos, /seq_zz/);
  assert.doesNotMatch(avisos, /lado_ww|um_selo/);
});
