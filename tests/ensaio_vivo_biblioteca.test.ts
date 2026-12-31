// T49 itens 1 a 12, 14 e 16: o que o validar aceita, recusa e avisa, o registro dos efeitos e o som. Sem render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { comEfeito, nomeDoParametro, NOVOS, TODOS } from './efeitos_vivo_de_teste.ts';
import { LEVA2 } from './efeitos_leva2_de_teste.ts';

const texto = (cenas: string[]) => ['titulo: Efeitos', 'perfil: ensaio_vivo', 'musica: nenhuma', ...cenas, ''].join('\n');
const validar = (cenas: string[]) => validarRoteiroContraPerfil(interpretarRoteiro(texto(cenas)), carregarPerfil('ensaio_vivo'));

type Ficha = { nome: string; diz: string; frase: string; pede: unknown; segundos_minimos: number; som: unknown };

/** As fichas dos efeitos, onde quer que o catálogo do vivo_quadro as guarde. */
function fichas(): Map<string, Ficha> {
  const achadas = new Map<string, Ficha>();
  const andar = (valor: unknown, chave: string) => {
    if (!valor || typeof valor !== 'object') return;
    const v = valor as Record<string, unknown>;
    if ('diz' in v && 'segundos_minimos' in v) achadas.set(String(v.nome ?? chave), v as Ficha);
    else for (const [k, filho] of Object.entries(v)) andar(filho, k);
  };
  andar(METADADOS_CENAS.vivo_quadro, '');
  return achadas;
}
const fichaDe = (nome: string): Ficha => {
  const ficha = fichas().get(nome);
  assert.ok(ficha, `sem a ficha de "${nome}" no catalogo do vivo_quadro`);
  return ficha;
};

for (const [nome, pede] of Object.entries(TODOS)) {
  test(`T49 itens 1 a 6 e 11: ${nome} com o que pede e aceito`, () => {
    const r = validar([`== cena_do_efeito vivo_quadro | 9s | ${comEfeito(nome)}`]);

    assert.deepEqual(r.erros, []);
    assert.ok(fichas().has(nome), `${nome} fora do registro`);
  });

  for (const falta of pede) {
    const parametro = nomeDoParametro(falta);
    test(`T49 item 8: ${nome} sem ${parametro} e recusado com a cena, o que falta e a forma certa`, () => {
      const resto = pede.filter((p) => p !== falta).join(' ');
      const { erros } = validar([`== cena_torta vivo_quadro | 9s | imagem="obra.png" efeito=${nome} ${resto}`]);
      const erro = erros.find((e) => e.includes('cena_torta') && new RegExp(`\\b${parametro}\\b`).test(e));

      assert.ok(erro, erros.join(' | ') || 'o roteiro foi aceito');
      assert.ok(erro.includes(`${parametro}="`), `sem exemplo da forma certa: ${erro}`);
    });
  }
}

test('T49 item 4: a area da engrenagem e centro e raio; um numero so e recusado', () => {
  const { erros } = validar(['== cena_torta vivo_quadro | 9s | imagem="obra.png" efeito=engrenagem area="0.5"']);

  assert.ok(erros.some((e) => e.includes('cena_torta') && e.includes('x,y,raio')), erros.join(' | ') || 'aceito');
});

for (const nome of Object.keys(TODOS)) {
  test(`T49 item 12: a ficha de ${nome} tem nome, diz de ate 60, frase, pede, segundos_minimos e som`, () => {
    const ficha = fichaDe(nome);

    assert.ok(ficha.diz.length > 0 && ficha.diz.length <= 60, `diz: ${ficha.diz.length} caracteres`);
    assert.ok(ficha.frase.length > 0);
    assert.ok(ficha.segundos_minimos > 0);
    assert.ok(ficha.som && JSON.stringify(ficha.som).length > 2, 'sem som');
    for (const p of TODOS[nome]) assert.match(JSON.stringify(ficha.pede), new RegExp(nomeDoParametro(p)));
    if (TODOS[nome].length === 0) assert.doesNotMatch(JSON.stringify(ficha.pede), /recorte|fundo_limpo|area/);
  });
}

/** Os avisos que citam a cena e a duração mínima. */
function sobreCurta(nome: string, segundos: number): string[] {
  const minimo = fichaDe(nome).segundos_minimos;
  const { erros, avisos } = validar([`== cena_curta vivo_quadro | ${segundos}s | ${comEfeito(nome)}`]);
  assert.deepEqual(erros, [], 'cena curta e aviso, nunca recusa');
  const numero = new RegExp(`(^|[^\\d,.])${String(minimo).replace('.', '[,.]')}([,.]0)?\\s?s\\b`);
  return avisos.filter((a) => a.includes('cena_curta') && numero.test(a));
}

for (const nome of Object.keys(NOVOS)) {
  test(`T49 item 7: ${nome} em cena menor que a minima avisa com a duracao; em cena folgada nao avisa`, () => {
    const minimo = fichaDe(nome).segundos_minimos;
    assert.ok(minimo + 1 <= 9, `${nome}: a minima de ${minimo} s nao cabe numa cena de 9 s`);

    assert.equal(sobreCurta(nome, minimo - 0.5).length, 1);
    assert.deepEqual(sobreCurta(nome, minimo + 1), []);
  });
}

/** Sons como [nome, quadro]; a palavra "agora" é dita aos 3 s. */
function sons(params: string): [string, number][] {
  const roteiro = interpretarRoteiro(texto([`== c1 vivo_quadro | | ${params}`, 'vamos agora']));
  const audio = {
    modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: 9, metodo: 'teste',
    cenas: [{ id: 'c1', inicio_s: 0, fim_s: 9, fala_inicio_s: 0.5, fala_fim_s: 8, palavras: [[0.5, 1], [3, 3.5]] as [number, number][] }],
  };
  return montarTimelineProjeto(roteiro, carregarPerfil('ensaio_vivo'), audio, (s) => s).sons.map((s) => [s.arquivo, s.inicio]);
}
const temGravacao = (som: string) => existsSync(path.join(REPOSITORIO, 'assets', 'sons', `${som}.wav`))
  || new RegExp(`["']${som}["']|def ${som}\\b`).test(readFileSync(path.join(REPOSITORIO, 'engine', 'audio', 'sfx.py'), 'utf-8'));

for (const nome of Object.keys(NOVOS)) {
  test(`T49 item 9: ${nome} toca o som dele, que o projeto tem, e sons=nenhum desliga`, () => {
    const parado = new Set(sons('imagem="obra.png"').map(([n]) => n));
    const tocados = sons(comEfeito(nome, 'quando_efeito="agora"'));
    const proprios = tocados.filter(([n, quadro]) => !parado.has(n) && quadro >= 36 && quadro <= 150);

    assert.ok(proprios.length > 0, `sem som no efeito: ${JSON.stringify(tocados)}`);
    for (const [som] of tocados) assert.ok(temGravacao(som), `o projeto nao tem o som "${som}"`);
    assert.deepEqual(sons(comEfeito(nome, 'quando_efeito="agora" sons=nenhum')), []);
  });
}

const FALA_DE_8S = 'O velho guarda cruza o pátio enquanto a cidade inteira dorme e ninguém repara na porta aberta do fundo.';
const parada = (id: string, params = 'imagem="obra.png"') => [`== ${id} vivo_quadro | corte 8s | ${params}`, FALA_DE_8S];
// 25 cenas de 8 s: sem gesto, passa de 150 s; com gesto no meio, cada lado fica abaixo.
const lado = (nome: string) => Array.from({ length: 12 }, (_, i) => parada(`${nome}_${i}`)).flat();
const trecho = (meio: string[]) => [...lado('antes'), ...meio, ...lado('depois')];

test('T49 item 10: sem efeito no meio, o trecho longo recebe o aviso de gesto', () => {
  assert.ok(validar(trecho(parada('meio'))).avisos.some((a) => /gesto/i.test(a)));
});

for (const nome of Object.keys(NOVOS)) {
  test(`T49 item 10: ${nome} conta como gesto forte`, () => {
    const { erros, avisos } = validar(trecho(parada('meio', comEfeito(nome))));

    assert.deepEqual([erros, avisos.filter((a) => /gesto/i.test(a))], [[], []]);
  });
}

const calmas = (id: string) => [...parada(`${id}_um`), ...parada(`${id}_dois`)];
const QUALQUER_EFEITO = [...Object.keys(TODOS), ...Object.keys(LEVA2)];
/** Sem pedir nada além da imagem, das duas levas. */
const SO_A_IMAGEM = ['lanterna', 'esboco', 'ouro', 'constelacao', 'restauro', 'gravura'];

/** Os avisos de um efeito repetido: citam o efeito e dizem que ele se repete. */
function sobreRepetido(nome: string, vezes: number): string[] {
  // Duas cenas calmas depois de cada cópia: o aviso de momento (item 22) não entra neste caso.
  const cenas = Array.from({ length: vezes }, (_, i) => [...parada(`copia_${i}`, comEfeito(nome)), ...calmas(`depois_${i}`)]).flat();
  const { erros, avisos } = validar(cenas);
  assert.deepEqual(erros, [], 'repetir e aviso, nunca recusa');
  return avisos.filter((a) => new RegExp(`\\b${nome}\\b`).test(a) && !/não existe/.test(a) && /2|duas|repet|vez/i.test(a));
}
const citados = (aviso: string, nome: string) =>
  QUALQUER_EFEITO.filter((e) => e !== nome && new RegExp(`\\b${e}\\b`).test(aviso)).sort();

test('T49 item 14: um efeito usado 1 vez nao avisa', () => {
  assert.deepEqual(sobreRepetido('lanterna', 1), []);
});

test('T49 item 14: lanterna 2 vezes avisa e, so com a imagem, sugere so o que pede a imagem', () => {
  const lista = sobreRepetido('lanterna', 2);

  assert.equal(lista.length, 1, lista.join(' | ') || 'sem aviso');
  const sugeridos = citados(lista[0], 'lanterna');
  assert.ok(sugeridos.length >= 1 && sugeridos.length <= 3, lista[0]);
  assert.deepEqual(sugeridos.filter((e) => !SO_A_IMAGEM.includes(e)), []);
});

test('T49 item 14: fogo 2 vezes sugere de 1 a 3 efeitos que o fundo_limpo ja permite', () => {
  const lista = sobreRepetido('fogo', 2);
  assert.equal(lista.length, 1, lista.join(' | ') || 'sem aviso');
  const sugeridos = citados(lista[0], 'fogo');

  assert.ok(sugeridos.length >= 1 && sugeridos.length <= 3, lista[0]);
  assert.deepEqual(sugeridos.filter((e) => ![...SO_A_IMAGEM, 'tinta', 'agua', 'derreter', 'tear'].includes(e)), []);
});

test('T49 item 14: o efeito ja usado no video nao e sugerido', () => {
  const { avisos } = validar([...parada('um', comEfeito('lanterna')), ...calmas('a'), ...parada('dois', comEfeito('lanterna')),
    ...calmas('b'), ...parada('tres', comEfeito('esboco')), ...calmas('c')]);
  const aviso = avisos.find((a) => /\blanterna\b/.test(a) && !/não existe/.test(a) && /2|duas|repet|vez/i.test(a));

  assert.ok(aviso, avisos.join(' | '));
  assert.ok(!citados(aviso, 'lanterna').includes('esboco'), aviso);
});

test('T49 item 16: a engine nao tem nome de efeito entre aspas', () => {
  const engine = path.join(REPOSITORIO, 'engine');
  const nomes = new RegExp(`['"\`](${Object.keys(TODOS).join('|')})['"\`]`);
  for (const arquivo of readdirSync(engine, { recursive: true }) as string[]) {
    if (!/\.(tsx?|py)$/.test(arquivo) || /sfx\.py$/.test(arquivo)) continue;
    assert.doesNotMatch(readFileSync(path.join(engine, arquivo), 'utf-8'), nomes, arquivo);
  }
});
