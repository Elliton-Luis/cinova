// T10 comp. 2, 7, 8, 9 e 13: um quadro de cada cena nova, no Remotion de verdade, em escala pequena.
import {
  assertDiferentes, assertIguais, IMAGEM, lerPixels, linhaDoTempo, prepararQuadros, quadro,
} from './quadro_de_teste.ts';
import { orquestrador, rendersPedidos } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { FalaTimeline } from '../engine/contratos.ts';

prepararQuadros();

const MAL_ESCRITAS: [string, string][] = [
  ['frase sem parametros', 'ensaio_frase | 3s'],
  ['frase com destaque fora do texto', 'ensaio_frase | 3s | texto="— ... !" destaque="nada"'],
  ['comparacao com lado e foco errados', 'ensaio_comparacao | 3s | carimbo="X" carimbo_lado="cima" foco="meio"'],
  ['imagem com texto sem imagem', 'ensaio_imagem_texto | 3s | titulo="Só o título" credito="ninguém"'],
  ['ramos sem dois pontos', 'ensaio_mapa | 3s | centro="Poder" ramos="Igreja, dogma;;:" alerta="outro"'],
  ['mapa com lista vazia', 'ensaio_mapa | 3s | ramos="" quando_ramos=";;"'],
  ['eventos sem barra', 'ensaio_linha_tempo | 3s | eventos="1277;|;|sem data"'],
  ['linha do tempo com lista vazia', 'ensaio_linha_tempo | 3s | eventos=""'],
];

test('T10 comp. 7 e 8: parametro mal escrito nao quebra o render', async (t) => {
  for (const [nome, cena] of MAL_ESCRITAS) {
    await t.test(nome, async () => assert.ok((await quadro(linhaDoTempo(cena))).length > 0));
  }
});

const AUSENTE = 'ensaio_imagem | 3s | imagem="nao_existe.jpg" faixa="Faixa" quando_faixa="x#abc"';

test('T12 item 18: desenhar com um arquivo ausente para o render com erro claro', async () => {
  await assert.rejects(quadro(linhaDoTempo(AUSENTE)), (e: Error) => {
    assert.match(e.message, /nao_existe\.jpg/);
    assert.match(e.message, /cena\W{0,4}c1\b/i);
    return true;
  });
});

test('T10 comp. 8: no fluxo real a engine retira a imagem ausente e o texto aparece', async () => {
  // O projeto usa o Remotion dublê, que guarda o que iria para o render; o quadro é desenhado de verdade.
  const projeto = await orquestrador.criarProjeto({
    roteiroTexto: `titulo: Ausente\nperfil: ensaio_escuro\nfps: 24\nmusica: nenhuma\n== c1 ${AUSENTE}\n`,
    modoVoz: 'sem_voz', autoAvancarPrevia: false,
  });
  rendersPedidos.length = 0;
  await orquestrador.avancarOuRetomarProjeto(projeto.id, { ateEtapa: 'previa' });
  const timeline = rendersPedidos[0].timeline as unknown as ReturnType<typeof linhaDoTempo>;
  const [cena] = timeline.cenas;
  const semFaixa = { ...timeline, cenas: [{ ...cena, params: { ...cena.params, faixa: '' } }] };

  assert.ok(!cena.params.imagem, `a imagem ausente foi para o render: ${cena.params.imagem}`);
  assertDiferentes(await quadro({ ...timeline, sons: [] }), await quadro({ ...semFaixa, sons: [] }), 'com e sem a faixa');
});

test('T10 comp. 8: o item mal escrito aparece com o que tem', async (t) => {
  const casos: [string, string, string][] = [
    ['ramo sem dois pontos', 'ensaio_mapa | 3s | centro="A" ramos="Igreja"', 'ensaio_mapa | 3s | centro="A" ramos=""'],
    ['evento sem barra', 'ensaio_linha_tempo | 3s | eventos="1277"', 'ensaio_linha_tempo | 3s | eventos=""'],
  ];
  for (const [nome, comItem, semItem] of casos) {
    await t.test(nome, async () => {
      assertDiferentes(await quadro(linhaDoTempo(comItem)), await quadro(linhaDoTempo(semItem)));
    });
  }
});

const FRASE = 'ensaio_frase | 4s | texto="Todo muro cai"';
const falaEm = (inicio: number): FalaTimeline => ({
  id: 'f', arquivo: 'voz.wav', quem: 'narrador', texto: 'Todo muro cai', inicio, duracao: 30,
  palavras: [[0, 8], [10, 18], [20, 28]],
});

test('T10 comp. 2 e 9: a cena recebe o tempo da fala e o mesmo quadro sai igual', async () => {
  // A citação dita segue a fala (T31 item 8); a frase comum começa cedo mesmo com a fala tarde.
  const citacao = `${FRASE} citacao="true"`;
  const cedo = await quadro(linhaDoTempo(citacao, [falaEm(0)]), 36);
  const tarde = await quadro(linhaDoTempo(citacao, [falaEm(60)]), 36);

  assertDiferentes(cedo, tarde, 'fala cedo e fala tarde');
  await assertIguais(cedo, await quadro(linhaDoTempo(citacao, [falaEm(0)]), 36), 'o mesmo quadro');
});

test('T10 comp. 2: a cena antiga ignora as palavras', async () => {
  const antiga = (texto: string, falas: FalaTimeline[] = []) =>
    quadro(linhaDoTempo(`doc_citacao | 4s | texto="${texto}"`, falas, 'documentario_escuro'), 36);
  const sem = await antiga('Todo muro cai');

  await assertIguais(sem, await antiga('Todo muro cai', [falaEm(0)]), 'sem e com fala');
  // A tolerância ainda pega uma mudança visível.
  assertDiferentes(sem, await antiga('Todo muro caiu'), 'dois textos');
});

const [LARGURA, ALTURA, CLARO] = [480, 270, 170];

// Primeira e última linha (fração da altura) com algum ponto claro: texto ou imagem.
function faixaClara(png: Buffer): { topo: number; base: number } {
  const rgb = lerPixels(png);
  assert.equal(rgb.length, LARGURA * ALTURA * 3);
  const linhas = Array.from({ length: ALTURA }, (_, y) => y).filter((y) =>
    rgb.subarray(y * LARGURA * 3, (y + 1) * LARGURA * 3).some((v) => v > CLARO));
  assert.ok(linhas.length > 0, 'quadro sem conteúdo claro');
  return { topo: linhas[0] / ALTURA, base: (linhas[linhas.length - 1] + 1) / ALTURA };
}

async function faixas(cena: string) {
  const tl = linhaDoTempo(cena);
  const com = async (legendas: boolean) => faixaClara(await quadro({ ...tl, legendas }, 60));
  return { sem: await com(false), com: await com(true) };
}

const meio = (f: { topo: number; base: number }) => (f.topo + f.base) / 2;

test('T10 comp. 13: sem legenda o texto fica no centro, e com legenda deixa livre a faixa de baixo', async () => {
  const f = await faixas('ensaio_frase | 3s | texto="Todo muro cai um dia"');

  assert.ok(Math.abs(meio(f.sem) - 0.5) <= 0.05, `sem legenda: ${JSON.stringify(f.sem)}`);
  assert.ok(meio(f.com) < meio(f.sem) - 0.02, `com legenda: ${JSON.stringify(f.com)}`);
  assert.ok(f.com.base <= 0.8, `com legenda: ${JSON.stringify(f.com)}`);
});

test('T10 comp. 13: sem legenda a imagem fica no centro e usa ate 84 % da altura', async () => {
  const f = await faixas(IMAGEM);
  const altura = (x: { topo: number; base: number }) => x.base - x.topo;

  assert.ok(Math.abs(meio(f.sem) - 0.5) <= 0.02, `sem legenda: ${JSON.stringify(f.sem)}`);
  assert.ok(altura(f.sem) >= 0.8 && altura(f.sem) <= 0.85, `sem legenda: ${JSON.stringify(f.sem)}`);
  assert.ok(altura(f.com) < altura(f.sem) && f.com.base <= 0.82, `com legenda: ${JSON.stringify(f.com)}`);
});
