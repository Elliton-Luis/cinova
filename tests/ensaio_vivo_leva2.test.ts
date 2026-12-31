// T50: os oito efeitos da segunda leva com as regras da T49: aceitar, recusar, registro, som e referência. Sem render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';
import { nomeDoParametro } from './efeitos_vivo_de_teste.ts';
import { comEfeitoDaLeva2, LEVA2 } from './efeitos_leva2_de_teste.ts';

const texto = (cenas: string[]) => ['titulo: Leva', 'perfil: ensaio_vivo', 'musica: nenhuma', ...cenas, ''].join('\n');
const validar = (cenas: string[]) => validarRoteiroContraPerfil(interpretarRoteiro(texto(cenas)), carregarPerfil('ensaio_vivo'));

type Ficha = { diz: string; frase: string; pede: unknown; segundos_minimos: number; som: unknown };

function fichaDe(nome: string): Ficha {
  let achada: Ficha | undefined;
  const andar = (valor: unknown, chave: string) => {
    if (!valor || typeof valor !== 'object') return;
    const v = valor as Record<string, unknown>;
    if ('diz' in v && 'segundos_minimos' in v) {
      if (String(v.nome ?? chave) === nome) achada = v as Ficha;
    } else for (const [k, filho] of Object.entries(v)) andar(filho, k);
  };
  andar(METADADOS_CENAS.vivo_quadro, '');
  assert.ok(achada, `sem a ficha de "${nome}" no catalogo do vivo_quadro`);
  return achada;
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

const FALA_DE_8S = 'O velho guarda cruza o pátio enquanto a cidade inteira dorme e ninguém repara na porta aberta do fundo.';
const parada = (id: string, params = 'imagem="obra.png"') => [`== ${id} vivo_quadro | corte 8s | ${params}`, FALA_DE_8S];
// 25 cenas de 8 s: sem gesto, passa de 150 s; com gesto no meio, cada lado fica abaixo.
const lado = (nome: string) => Array.from({ length: 12 }, (_, i) => parada(`${nome}_${i}`)).flat();
const trecho = (meio: string[]) => [...lado('antes'), ...meio, ...lado('depois')];

for (const [nome, pede] of Object.entries(LEVA2)) {
  test(`T50 item ${nome}: e aceito com o que pede e conta como gesto forte`, () => {
    const r = validar(trecho(parada('meio', comEfeitoDaLeva2(nome))));

    assert.deepEqual([r.erros, r.avisos.filter((a) => /gesto|não existe/i.test(a))], [[], []]);
  });

  for (const falta of pede) {
    const parametro = nomeDoParametro(falta);
    test(`T50: ${nome} sem ${parametro} e recusado com a cena, o que falta e a forma certa`, () => {
      const { erros } = validar([`== cena_torta vivo_quadro | 9s | imagem="obra.png" efeito=${nome}`]);
      const erro = erros.find((e) => e.includes('cena_torta') && new RegExp(`\\b${parametro}\\b`).test(e));

      assert.ok(erro, erros.join(' | ') || 'o roteiro foi aceito');
      assert.ok(erro.includes(`${parametro}="`), `sem exemplo da forma certa: ${erro}`);
    });
  }

  test(`T50: a ficha de ${nome} tem diz de ate 60, frase, pede, segundos_minimos e som`, () => {
    const ficha = fichaDe(nome);

    assert.ok(ficha.diz.length > 0 && ficha.diz.length <= 60, `diz: ${ficha.diz.length} caracteres`);
    assert.ok(ficha.frase.length > 0);
    assert.ok(ficha.som && JSON.stringify(ficha.som).length > 2, 'sem som');
    assert.ok(ficha.segundos_minimos > 0 && ficha.segundos_minimos <= 8, `${ficha.segundos_minimos} s`);
    for (const p of pede) assert.match(JSON.stringify(ficha.pede), new RegExp(nomeDoParametro(p)));
    if (pede.length === 0) assert.doesNotMatch(JSON.stringify(ficha.pede), /recorte|fundo_limpo|area/);
  });

  test(`T50: ${nome} em cena menor que a minima avisa com a duracao`, () => {
    const minimo = fichaDe(nome).segundos_minimos;
    const { erros, avisos } = validar([`== cena_curta vivo_quadro | ${minimo - 0.5}s | ${comEfeitoDaLeva2(nome)}`]);
    const numero = new RegExp(`(^|[^\\d,.])${String(minimo).replace('.', '[,.]')}([,.]0)?\\s?s\\b`);

    assert.deepEqual(erros, []);
    assert.equal(avisos.filter((a) => a.includes('cena_curta') && numero.test(a)).length, 1, avisos.join(' | '));
  });

  test(`T50: ${nome} toca o som dele, que o projeto tem, e sons=nenhum desliga`, () => {
    const parado = new Set(sons('imagem="obra.png"').map(([n]) => n));
    const tocados = sons(comEfeitoDaLeva2(nome, 'quando_efeito="agora"'));

    assert.ok(tocados.some(([n, quadro]) => !parado.has(n) && quadro >= 36 && quadro <= 150), JSON.stringify(tocados));
    for (const [som] of tocados) assert.ok(temGravacao(som), `o projeto nao tem o som "${som}"`);
    assert.deepEqual(sons(comEfeitoDaLeva2(nome, 'quando_efeito="agora" sons=nenhum')), []);
  });
}

test('T50: referencia efeitos lista os oito, cada um com uma linha pronta', () => {
  const r = spawnSync(process.execPath, ['cabine/cli.ts', 'referencia', 'efeitos', '--perfil=ensaio_vivo'],
    { cwd: REPOSITORIO, env: process.env, encoding: 'utf-8', timeout: 60_000 });
  const linhas = r.stdout.split(/\r?\n/);
  const faltam = Object.entries(LEVA2).filter(([nome, pede]) => !linhas.some((l) =>
    new RegExp(`efeito=${nome}\\b`).test(l) && pede.every((p) => l.includes(`${nomeDoParametro(p)}=`)))).map(([nome]) => nome);

  assert.equal(r.status, 0, r.stderr);
  assert.deepEqual(faltam, []);
});

test('T50: a engine nao tem nome de efeito da segunda leva entre aspas', () => {
  const engine = path.join(REPOSITORIO, 'engine');
  const nomes = new RegExp(`['"\`](${Object.keys(LEVA2).join('|')})['"\`]`);
  for (const arquivo of readdirSync(engine, { recursive: true }) as string[]) {
    if (!/\.(tsx?|py)$/.test(arquivo) || /sfx\.py$/.test(arquivo)) continue;
    assert.doesNotMatch(readFileSync(path.join(engine, arquivo), 'utf-8'), nomes, arquivo);
  }
});
