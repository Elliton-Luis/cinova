// T33 comp. 1, 2, 4, 6 e 8: sem render. Os perfis de teste vivem numa cópia do repositório.
import { gravarRoteiro, PASTA_DADOS_TESTE, rodarCli } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/hash_segmento.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { copiarRepositorio } from './copia_do_repositorio.ts';

let copia: ReturnType<typeof copiarRepositorio>;

function criarPerfil(id: string, filme: unknown): void {
  const perfis = path.join(copia.raiz, 'perfis');
  const perfil = JSON.parse(readFileSync(path.join(perfis, 'ensaio_escuro', 'perfil.json'), 'utf-8'));
  delete perfil.filme_antigo;
  mkdirSync(path.join(perfis, id));
  writeFileSync(path.join(perfis, id, 'perfil.json'),
    JSON.stringify({ ...perfil, id, ...(filme === undefined ? {} : { filme_antigo: filme }) }));
}

const VALIDOS: [string, unknown][] = [['filme_zero', 0], ['filme_meio', 0.5], ['filme_um', 1], ['filme_sem', undefined]];
const INVALIDOS: [string, unknown][] = [['filme_abaixo', -0.1], ['filme_acima', 1.1], ['filme_texto', 'forte']];

before(() => {
  copia = copiarRepositorio({ comDependencias: true });
  for (const [id, valor] of [...VALIDOS, ...INVALIDOS]) criarPerfil(id, valor);
});
after(() => copia.apagar());

let contador = 0;
async function planejar(cenas: string[], cabecalho: string[] = [], perfil = 'ensaio_escuro') {
  const roteiro = gravarRoteiro(`t33_${++contador}`, cenas, cabecalho, perfil);
  const r = await rodarCli(['plano', roteiro], { raiz: copia.raiz, dubles: ['plano_sem_render_duble.ts'] });
  return { status: r.status, saida: `${r.stdout}\n${r.stderr}` };
}

const CURTO = ['== a1 ensaio_frase | 6s | texto="Ideia"'];
const recusado = (r: { status: number; saida: string }) => r.status !== 0 || /filme_antigo/.test(r.saida);

test('T33 comp. 1: o ensaio_escuro usa 1', () => {
  assert.equal((carregarPerfil('ensaio_escuro') as { filme_antigo?: number }).filme_antigo, 1);
});

describe('T33 comp. 1 e 2: valores aceitos e recusados', { concurrency: 4 }, () => {
  for (const [id] of VALIDOS) {
    test(`T33 comp. 1: perfil ${id} e aceito sem aviso`, async () => {
      const r = await planejar(CURTO, [], id);

      assert.equal(r.status, 0, r.saida);
      assert.doesNotMatch(r.saida, /filme_antigo/);
    });
  }
  for (const [id, valor] of INVALIDOS) {
    test(`T33 revisao 4: perfil com filme_antigo ${valor} da erro`, async () => {
      const r = await planejar(CURTO, [], id);

      assert.notEqual(r.status, 0, r.saida);
      assert.match(r.saida, /filme_antigo/);
    });
  }
  for (const valor of ['0', '0.5', '1']) {
    test(`T33 comp. 2: cabecalho filme_antigo: ${valor} e aceito sem aviso`, async () => {
      const r = await planejar(CURTO, [`filme_antigo: ${valor}`]);

      assert.equal(r.status, 0, r.saida);
      assert.doesNotMatch(r.saida, /filme_antigo/);
    });
  }
  for (const valor of ['-0.1', '1.1', 'forte']) {
    test(`T33 comp. 2: cabecalho filme_antigo: ${valor} e recusado ou avisado`, async () => {
      const r = await planejar(CURTO, [`filme_antigo: ${valor}`]);

      assert.ok(recusado(r), r.saida);
    });
  }
});

/** Seis cenas; as `trocas` primeiras depois da abertura levam filme=troca. */
const video = (trocas: number, ultima = 10): string[] => [10, 10, 10, 10, 10, ultima]
  .map((s, i) => `== a${i} ensaio_frase | ${s}s | texto="Ideia"${i >= 1 && i <= trocas ? ' filme=troca' : ''}`);

async function avisosDeTroca(cenas: string[], perfil = 'ensaio_escuro'): Promise<string> {
  const r = await planejar(cenas, [], perfil);
  assert.equal(r.status, 0, r.saida);
  return r.saida.split(/\r?\n/).filter((l) => /troca/i.test(l) && !/ensaio_|Ideia/.test(l)).join('\n');
}

describe('T33 comp. 4: avisos do plano', { concurrency: 4 }, () => {
  const COM_AVISO: [string, string[]][] = [['61 s sem troca', video(0, 11)], ['61 s com 5 trocas', video(5, 11)]];
  const SEM_AVISO: [string, string[]][] = [
    ['60 s sem troca', video(0)], ['61 s com 1 troca', video(1, 11)], ['61 s com 4 trocas', video(4, 11)],
  ];
  for (const [nome, cenas] of COM_AVISO) {
    test(`T33 comp. 4: ${nome} gera aviso`, async () => assert.notEqual(await avisosDeTroca(cenas), ''));
  }
  for (const [nome, cenas] of SEM_AVISO) {
    test(`T33 comp. 4: ${nome} nao gera aviso`, async () => assert.equal(await avisosDeTroca(cenas), ''));
  }
  test('T33 comp. 1: perfil sem o campo nao ganha o aviso de troca', async () => {
    assert.equal(await avisosDeTroca(video(0, 11), 'filme_sem'), '');
  });
});

test('T33 revisao 2: transicao escolhida numa troca gera aviso no plano', async () => {
  const cenas = video(1, 11);
  const escolhida = cenas.map((c) => (c.includes('filme=troca') ? c.replace('| 10s', '| dissolve 10s') : c));
  const avisos = async (lista: string[]) => (await planejar(lista)).saida.split(/\r?\n/)
    .filter((l) => /transi/i.test(l) && /troca/i.test(l)).join('\n');

  assert.notEqual(await avisos(escolhida), '');
  assert.equal(await avisos(cenas), '');
});

test('T33 revisao 4: filme desconhecido e troca na primeira cena geram aviso no validar', async (t) => {
  const avisos = (primeira: string, segunda: string) => {
    const texto = `titulo: F\nperfil: ensaio_escuro\n== c1 ensaio_frase | 6s | texto="Um" ${primeira}\n`
      + `== c2 ensaio_frase | 6s | texto="Dois" ${segunda}\n`;
    return validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil('ensaio_escuro'), 'sem_voz')
      .avisos.filter((a) => /filme/i.test(a));
  };
  await t.test('troca na segunda cena: sem aviso', () => assert.deepEqual(avisos('', 'filme=troca'), []));
  await t.test('filme desconhecido', () => assert.equal(avisos('', 'filme=trocar').length, 1));
  await t.test('troca na primeira cena', () => assert.equal(avisos('filme=troca', '').length, 1));
});

function linha(cabecalho: string, extra = ''): TimelineProjeto {
  const texto = `titulo: F\nperfil: ensaio_escuro\nmusica: nenhuma\n${cabecalho}\n== c1 ensaio_frase | 4s | texto="Um"\n`
    + `== c2 ensaio_frase | 4s | texto="Dois" ${extra}\n`;
  return montarTimelineProjeto(interpretarRoteiro(texto), carregarPerfil('ensaio_escuro'), { modo: 'sem_voz' }, (s) => s);
}
const hash = (tl: TimelineProjeto, inicio = tl.cenas[0].inicio) =>
  hashSegmentoCena(tl, { ...tl.cenas[0], inicio }, 1, 'base', PASTA_DADOS_TESTE);

test('T33 comp. 8: o efeito e a troca nao mudam a duracao nem os sons', () => {
  const [sem, com] = [linha('filme_antigo: 0'), linha('filme_antigo: 1', 'filme=troca')];

  assert.deepEqual([com.duracao, com.sons], [sem.duracao, sem.sons]);
});

test('T33 comp. 2 e 6: o segmento guardado vence quando a forca ou o lugar da cena mudam', () => {
  const com = linha('filme_antigo: 1');

  assert.notEqual(hash(com), hash(linha('filme_antigo: 0')), 'força');
  assert.notEqual(hash(com), hash(com, 240), 'lugar da cena no vídeo');
});

test('T33 Nunca: a camada de video nao usa sorteio livre, relogio nem if de perfil', () => {
  const pasta = path.resolve(import.meta.dirname, '../engine/video');
  for (const nome of readdirSync(pasta)) {
    const codigo = readFileSync(path.join(pasta, nome), 'utf-8');

    assert.doesNotMatch(codigo, /Math\.random|Date\.now|perfil\s*[!=]==/, nome);
  }
});
