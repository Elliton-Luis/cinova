// T26 comp. 13, 17 e 18: o som do selo, do perfil até o áudio final.
import { FPS, PASTA_DADOS_TESTE, PRINT, ensaio, ffmpeg, fala, gravarCor, logo, noAcervo, print, roteiroDe, sons, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { amostras, nivel, pastaNova } from './ensaio_som_de_teste.ts';
import './remotion_duble.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import { mixarTimelineDoProjeto, montarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { ManifestoProjeto } from '../engine/contratos.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

const { produzirFinal } = await import('./legendas_de_projeto.ts');
for (const [nome, hz] of [['carimbo_borracha', 3000], ['papel_pousando', 5000]] as const) {
  ffmpeg(['-f', 'lavfi', '-i', `sine=frequency=${hz}:sample_rate=48000`, '-t', '0.5', '-ac', '2',
    noAcervo('assets', 'sons', `${nome}.wav`)]);
}

const FALAS = fala('veja a netflix e um bom tempo depois agora fim'); // veja 1 s, netflix 2 s, tempo 3,5 s, fim 5,5 s
const uma = (mais: CenaDeSelo): CenaDeSelo[] => [{ falas: FALAS, ...mais }];
const tocam = (cenas: CenaDeSelo[]) => sons(cenas).map((s) => [s.arquivo, s.volume]);

test('T26 comp. 13: print toca papel_pousando e selo de carta toca carimbo_borracha, com o volume do foley', () => {
  assert.deepEqual(tocam(uma({ selos: [print('veja')], falas: fala('veja so') })), [['papel_pousando', 1.8]]);
  assert.deepEqual(tocam(uma({ selos: [logo('netflix', 'veja')], falas: fala('veja so') })), [['carimbo_borracha', 0.79]]);
  assert.deepEqual(tocam(uma({ falas: fala('a netflix subiu') })), [['carimbo_borracha', 0.79]]);
});

test('T26 comp. 13: os selos seguem o intervalo minimo de 2 s', () => {
  assert.equal(sons(uma({ selos: [print('veja'), print('netflix')] })).length, 1);
  assert.equal(sons(uma({ selos: [print('veja'), print('tempo')] })).length, 2);
});

test('T26 comp. 13: o selo a menos de 2 s de um som do roteiro nao toca, e a 2 s ou mais toca', () => {
  const com = (segundo: number) => tocam([{ sons: [`impacto ${segundo}`] }, { selos: [print('veja')], falas: fala('veja so') }])
    .map(([n]) => n); // o selo entra aos 11 s do video

  assert.deepEqual(com(9.5), ['impacto']);
  assert.deepEqual(com(8), ['impacto', 'papel_pousando']);
});

test('T26 comp. 17: na cena com ~, o selo toca o seu som junto do som pedido', async (t) => {
  await t.test('print', () => assert.deepEqual(
    tocam(uma({ selos: [print('veja')], sons: ['impacto 8'], falas: fala('veja so') })).map(([n]) => n),
    ['papel_pousando', 'impacto']));
  await t.test('selo de carta', () => assert.deepEqual(
    tocam(uma({ selos: [logo('netflix', 'veja')], sons: ['impacto 8'] })).map(([n]) => n), ['carimbo_borracha', 'impacto']));
  await t.test('logo automatico', () => assert.deepEqual(
    tocam(uma({ sons: ['impacto 8'] })).map(([n]) => n), ['carimbo_borracha', 'impacto']));
});

test('T26 comp. 17: o ~ continua a trocar os sons automaticos da cena, e so eles', () => {
  const risco = (sons_?: string[]) => tocam([{ params: 'texto="Sem prova" risco="prova"', selos: [print('veja')],
    sons: sons_, falas: fala('veja que sem dado nenhum nao ha prova') }]).map(([n]) => n); // prova aos 4,5 s

  assert.deepEqual(risco(), ['papel_pousando', 'caneta_papel']);
  assert.deepEqual(risco(['impacto 8']), ['papel_pousando', 'impacto']);
});

test('T26 comp. 17: no conflito de intervalo na mesma cena, o ~ ganha', async (t) => {
  const com = (segundo: number) =>
    tocam(uma({ selos: [print('veja')], sons: [`impacto ${segundo}`], falas: fala('veja so') })).map(([n]) => n);
  const CASOS: [number, string[]][] = [ // o selo entra em 1 s
    [1, ['impacto']], [2.9, ['impacto']], [3, ['papel_pousando', 'impacto']],
  ];
  for (const [segundo, esperado] of CASOS) {
    await t.test(`~ aos ${segundo} s`, () => assert.deepEqual(com(segundo), esperado));
  }
});

test('T26 comp. 17: o som do selo respeita o teto dos efeitos', async () => {
  const perfil = ensaio();
  const roteiro = interpretarRoteiro(roteiroDe([{ segundos: 4, selos: [`imagem="${PRINT}"`] }]));
  const pasta = pastaNova();
  gravarCor(path.join(pasta, PRINT), '0xFF00FF', '800x500');
  const manifesto = { modo_voz: 'sem_voz', idioma: 'pt-br', caminhos: {} } as unknown as ManifestoProjeto;
  const timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pasta);
  const wav = path.join(pasta, 'audio_final.wav');

  await mixarTimelineDoProjeto(timeline, roteiro, perfil, pasta, wav);

  const pico = 20 * Math.log10(amostras(wav).reduce((m, v) => Math.max(m, Math.abs(v)), 0));
  assert.ok(pico > -40 && pico <= -8.5, `pico ${pico} dBFS; teto -9`);
});

test('T26 comp. 18: @ selo sem quando entra 0,5 s depois do comeco da cena', async (t) => {
  const CASOS: [string, string][] = [[`imagem="${PRINT}"`, 'papel_pousando'], ['logo=netflix lugar=centro', 'carimbo_borracha']];
  for (const [selo, som] of CASOS) {
    await t.test(selo, () => {
      const [unico, ...resto] = sons([{ segundos: 3 }, { selos: [selo], falas: fala('veja so') }]);

      assert.deepEqual([unico.arquivo, resto.length], [som, 0]);
      assert.ok(unico.inicio >= 3.5 * FPS && unico.inicio <= 3.5 * FPS + 6, `quadro ${unico.inicio}; esperado ${3.5 * FPS}`);
    });
  }
});

test('T26 comp. 13: sons=nenhum cala o selo pedido e o automatico, so naquela cena', () => {
  const muda = uma({ params: 'texto="Ideia" sons=nenhum', selos: [print('veja')] });

  assert.deepEqual(sons(muda), []);
  assert.equal(sons([...muda, { selos: [print('veja')], falas: fala('veja so') }]).length, 1);
});

test('T26 comp. 13: no video produzido o carimbo do logo automatico se ouve na palavra', async () => {
  const projeto = await produzirFinal('Selo com som', [{ fala: 'a netflix subiu', inicios: [0.5, 2, 3] }]);

  const x = amostras(path.join(PASTA_DADOS_TESTE, projeto.caminhos.pasta_projeto, 'audio_final.wav'));
  const [antes, naHora] = [nivel(x, [3000], 1.4, 1.8), nivel(x, [3000], 2, 2.4)];
  assert.ok(naHora > antes + 20 && naHora > -60, `antes ${antes} dB, na palavra ${naHora} dB (quadro ${2 * FPS})`);
});
