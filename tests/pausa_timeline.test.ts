// T48 comp. 2, 3, 4 e 6: o que anda na linha do tempo e na legenda quando há pausa.
import { comAudioUnico, semVoz, texto, type Cena } from './pausa_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';

const { listarTrechosDoVideo, gerarAssEmFrases } = await import('../engine/audio/legendas_em_frases.ts');
const { listarTrechosEmLinhas } = await import('../engine/audio/legendas_ass.ts');
const { montarTimelineProjeto } = await import('../engine/audio/timeline.ts');
const { carregarPerfil } = await import('../engine/perfis_loader.ts');
const { interpretarRoteiro } = await import('../engine/roteiro/parser.ts');

const cenas = (pausa0 = '', pausa1 = ''): Cena[] => [
  { id: 'c0', params: pausa0, ate: 2, sons: ['impacto quando="dois"'], palavras: [['um', 0.5, 1], ['dois.', 1.25, 1.75]] },
  { id: 'c1', params: pausa1, ate: 4, sons: ['sino quando="quatro"'], palavras: [['tres', 2.25, 2.75], ['quatro.', 3, 3.5]] },
  { id: 'c2', sons: ['whoosh 0.5'], palavras: [['cinco', 4.5, 5], ['seis.', 5.25, 5.75]] },
];
const inicios = (l: { inicio: number }[]) => l.map((c) => c.inicio);
const sons = (l: { arquivo: string; inicio: number }[]) => l.map((s) => [path.basename(s.arquivo), s.inicio]);
const somar = (v: number[], d: number[]) => v.map((x, i) => x + d[i]);

test('T48 comp. 2: cenas, falas, palavras, sons e legendas seguintes andam o mesmo tempo', async () => {
  const [{ timeline: sem }, { timeline: com }] = [await comAudioUnico(cenas(), 6), await comAudioUnico(cenas('pausa=2', 'pausa=1'), 6)];

  assert.equal(com.duracao, sem.duracao + 72);
  assert.deepEqual(inicios(com.cenas), somar(inicios(sem.cenas), [0, 48, 72]));
  assert.deepEqual(com.cenas.map((c) => c.duracao), somar(sem.cenas.map((c) => c.duracao), [48, 24, 0]));
  assert.deepEqual(inicios(com.falas), somar(inicios(sem.falas), [0, 48, 72]));
  assert.deepEqual(com.falas.map((f) => [f.duracao, f.palavras]), sem.falas.map((f) => [f.duracao, f.palavras]));
  assert.deepEqual(sons(com.sons), sons(sem.sons).map(([n, q], i) => [n, (q as number) + [0, 48, 72][i]]));
  const trechos = (tl: typeof sem) => listarTrechosDoVideo(tl).map((t) => [t.linhas.join(' '), Math.round(t.inicio_s * 1000)]);
  assert.deepEqual(trechos(com), trechos(sem).map(([l, ms], i) => [l, (ms as number) + [0, 2000, 3000][i]]));
});

test('T48 comp. 3: com TTS, a pausa vem depois da ultima fala da cena', () => {
  const clipe = { arquivoRelInterm: 'f.wav', arquivoAbsoluto: 'f.wav', duracao: 1 };
  const linha = (pausa: string) => montarTimelineProjeto(
    interpretarRoteiro(texto([{ id: 'c0', params: pausa }, { id: 'c1' }]).replace(/^(== .*)$/gm, '$1\nnarrador: Um.\nnarrador: Dois.').replace(/corte 3s/g, 'corte')),
    carregarPerfil('ensaio_escuro'), { modo: 'tts', clipes: { c0_0: clipe, c0_1: clipe, c1_0: clipe, c1_1: clipe } }, (s) => s,
  );
  const [sem, com] = [linha(''), linha('pausa=2')];

  assert.deepEqual(com.cenas.map((c) => c.duracao), somar(sem.cenas.map((c) => c.duracao), [48, 0]));
  assert.deepEqual(inicios(com.falas), somar(inicios(sem.falas), [0, 0, 48, 48]));
});

test('T48 comp. 3: sem fala, a pausa soma a duracao da cena', async () => {
  const { timeline } = await semVoz(texto([{ id: 'c0', params: 'pausa=1.5', segundos: 3 }, { id: 'c1', segundos: 3 }]));

  assert.deepEqual(timeline.cenas.map((c) => [c.inicio, c.duracao]), [[0, 108], [108, 72]]);
  assert.equal(timeline.duracao, 180);
});

test('T48 comp. 4: a legenda some ate 0,4 s depois da ultima palavra antes da pausa', async () => {
  const { timeline, pasta } = await comAudioUnico(cenas('pausa=2'), 6);
  const limite = 1.75 + 0.4 + 0.5 / 24;
  const fimDe = (trechos: { fim_s: number; linhas: string[] }[]) => trechos.find((t) => /dois/i.test(t.linhas.join(' ')))!.fim_s;
  const ass = path.join(pasta, 'legenda.ass');
  gerarAssEmFrases(timeline, ass, 1920, 1080);
  const dialogo = readFileSync(ass, 'utf-8').split('\n').find((l) => l.startsWith('Dialogue') && /dois/i.test(l))!;

  assert.ok(Number(dialogo.split(',')[2].split(':')[2]) <= limite, dialogo);
  assert.ok(fimDe(listarTrechosDoVideo(timeline)) <= limite);
  assert.ok(fimDe(listarTrechosEmLinhas(timeline)) <= limite);
});

// Valores de antes da T48: um roteiro sem `pausa` não muda.
test('T48 comp. 6: sem pausa, a linha do tempo de audio unico sai igual a de antes', async () => {
  const { timeline } = await comAudioUnico(cenas(), 6);

  assert.equal(timeline.duracao, 144);
  assert.deepEqual(timeline.cenas.map((c) => [c.inicio, c.duracao]), [[0, 48], [48, 48], [96, 48]]);
  assert.deepEqual(timeline.falas.map((f) => [f.inicio, f.duracao, f.palavras]), [
    [12, 30, [[0, 12], [18, 30]]],
    [54, 30, [[0, 12], [18, 30]]],
    [108, 30, [[0, 12], [18, 30]]],
  ]);
  assert.deepEqual(sons(timeline.sons), [['impacto.wav', 30], ['sino.wav', 72], ['whoosh.wav', 108]]);
});

test('T48 comp. 6: sem pausa, a linha do tempo sem voz sai igual a de antes', async () => {
  const { timeline } = await semVoz(texto([{ id: 'c0', segundos: 3 }, { id: 'c1', segundos: 4 }], undefined, 'documentario_escuro', 'doc_abertura', 'titulo="Um"'), 'documentario_escuro');

  assert.deepEqual(timeline.cenas.map((c) => [c.inicio, c.duracao, c.transicao]), [[0, 72, 'corte'], [72, 96, 'corte']]);
  assert.equal(timeline.duracao, 168);
});
