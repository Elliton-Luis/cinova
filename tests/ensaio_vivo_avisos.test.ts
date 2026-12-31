// T48 itens 32, 33, 34, 39 e 40: o que o validar avisa num roteiro do ensaio_vivo, sem recusar. Sem render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { listarCenasDoPerfil } from '../perfis/catalogo_cenas.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';

/** Os avisos do validar; nenhum caso daqui pode virar erro. */
function avisos(cenas: string[], perfil = 'ensaio_vivo'): string[] {
  const texto = ['titulo: Avisos', `perfil: ${perfil}`, 'musica: nenhuma', ...cenas, ''].join('\n');
  const resultado = validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil(perfil));
  assert.deepEqual(resultado.erros, [], 'o aviso nunca recusa');
  return resultado.avisos;
}

// "lanterna" é a primeira palavra de uma fala e a última da outra; cada fala dura cerca de 6 s.
const NO_COMECO = 'Lanterna na mão o velho guarda cruza o pátio enquanto a cidade inteira dorme sem pressa.';
const NO_FIM = 'O velho guarda cruza o pátio enquanto a cidade inteira dorme sem pressa com a lanterna.';

const MOMENTOS = [
  ['quando_titulo', 'vivo_quadro', 'imagem="a.png" titulo="Luz acesa"'],
  ['quando_risco', 'vivo_quadro', 'imagem="a.png" titulo="Luz acesa" risco="acesa"'],
  ['quando_termo', 'vivo_definicao', 'imagem="a.png" termo="Vigília" significado="Ficar acordado por alguém."'],
  ['quando_titulo_final', 'vivo_troca', 'imagem="a.png" recorte="r.png" titulo_final="Outro mundo"'],
];
const cena = (tipo: string, params: string, fala: string) => [`== cena_da_luz ${tipo} | | ${params}`, fala];
const sobreOTexto = (lista: string[]) => lista.filter((a) => a.includes('cena_da_luz') && /lanterna/i.test(a));

for (const [momento, tipo, params] of MOMENTOS) {
  test(`T48 item 32: ${momento} na ultima palavra avisa com a cena e a palavra`, () => {
    const lista = avisos(cena(tipo, `${params} ${momento}="lanterna"`, NO_FIM));

    assert.equal(sobreOTexto(lista).length, 1, lista.join(' | '));
  });

  test(`T48 item 32: ${momento} na primeira palavra nao avisa`, () => {
    assert.deepEqual(sobreOTexto(avisos(cena(tipo, `${params} ${momento}="lanterna"`, NO_COMECO))), []);
  });
}

test('T48 item 32: a pausa da cena conta como tempo de tela', () => {
  const [, tipo, params] = MOMENTOS[0];

  assert.deepEqual(sobreOTexto(avisos(cena(tipo, `${params} quando_titulo="lanterna" pausa=2`, NO_FIM))), []);
});

test('T48 item 32: o mesmo tempo, com cerca de 2,4 s de tela, basta no vivo_quadro e falta no vivo_definicao', () => {
  const [, , definicao] = MOMENTOS[2];
  const quadro = avisos(cena('vivo_quadro', 'imagem="a.png" titulo="Luz" quando_titulo="lanterna" pausa=2', NO_FIM));
  const outra = avisos(cena('vivo_definicao', `${definicao} quando_termo="lanterna" pausa=2`, NO_FIM));

  assert.deepEqual(sobreOTexto(quadro), []);
  assert.equal(sobreOTexto(outra).length, 1, outra.join(' | '));
});

// T49 item 7: o efeito começa na palavra e precisa do tempo dele antes do fim da cena.
const FOGO = 'imagem="a.png" efeito=fogo fundo_limpo="f.png" quando_efeito="lanterna"';

test('T49 item 7: quando_efeito na ultima palavra avisa com a cena, a palavra, o efeito e o que fazer', () => {
  const lista = avisos(cena('vivo_quadro', FOGO, NO_FIM));
  const meus = sobreOTexto(lista);

  assert.equal(meus.length, 1, lista.join(' | '));
  assert.match(meus[0], /fogo|efeito/i);
  assert.match(meus[0], /pausa|antes|cedo|outra palavra|use |troque|aumente/i);
});

test('T49 item 7: quando_efeito na primeira palavra nao avisa', () => {
  assert.deepEqual(sobreOTexto(avisos(cena('vivo_quadro', FOGO, NO_COMECO))), []);
});

// Os dois efeitos da primeira versão também começam na palavra.
for (const [nome, params] of [
  ['quebra', 'efeito=quebra area="0.3,0.3;0.7,0.3;0.5,0.7" fundo_limpo="f.png"'],
  ['chao_cai', 'efeito=chao_cai area="0.6" recorte="r.png"'],
]) {
  const comQuando = `imagem="a.png" ${params} quando_efeito="lanterna"`;

  test(`T49 item 7: ${nome} com quando_efeito na ultima palavra avisa`, () => {
    const meus = sobreOTexto(avisos(cena('vivo_quadro', comQuando, NO_FIM)));

    assert.equal(meus.length, 1, meus.join(' | '));
    assert.ok(meus[0].includes(nome), meus[0]);
  });

  test(`T49 item 7: ${nome} com quando_efeito a tempo nao avisa`, () => {
    assert.deepEqual(sobreOTexto(avisos(cena('vivo_quadro', comQuando, NO_COMECO))), []);
  });
}

// T49 item 16: o nome do gesto é dado do perfil; a engine não o escreve.
test('T49 item 16: nenhum avisos_*.ts da engine cita nome de gesto de perfil em mensagem', () => {
  const pasta = path.join(REPOSITORIO, 'engine', 'roteiro');
  const citados = readdirSync(pasta).filter((n) => /^avisos_.*\.ts$/.test(n)).flatMap((arquivo) => {
    const codigo = readFileSync(path.join(pasta, arquivo), 'utf-8').replace(/\/\*[\s\S]*?\*\/|^\s*\/\/.*$|\s\/\/ .*$/gm, '');
    const textos = codigo.match(/'(?:\\.|[^'\\\n])*'|"(?:\\.|[^"\\\n])*"|`(?:\\.|[^`\\])*`/g) ?? [];
    return textos.filter((t) => /ch[aã]o que cai|chao_cai|aur[eé]ola|\bquebra\b(?! de)/i.test(t)).map((t) => `${arquivo}: ${t}`);
  });

  assert.deepEqual(citados, []);
});

// T48 itens 33 e 41.
const COM_E_SEM_IMAGEM: [string, string, boolean, boolean][] = [
  ['ensaio_linha_tempo', 'titulo="Disputa" eventos="1277|Censura;1323|Resposta"', true, true],
  ['ensaio_frase', 'texto="Luz acesa"', true, false],
];
for (const [tipo, params, semImagem, comImagem] of COM_E_SEM_IMAGEM) {
  for (const [nome, extra, avisa] of [['sem', '', semImagem], ['com', 'imagem="a.png"', comImagem]] as const) {
    test(`T48 item 41: ${tipo} ${nome} imagem ${avisa ? 'avisa' : 'nao avisa'}`, () => {
      const lista = avisos([...quadro('antes'), `== cartao_no_meio ${tipo} | 4s | ${params} ${extra}`, ...quadro('depois')]);

      assert.equal(lista.some((a) => a.includes('cartao_no_meio')), avisa, lista.join(' | '));
    });
  }
}

// Cerca de 8 s por cena, pela duração escrita e pela fala.
const FALA_DE_8S = 'O velho guarda cruza o pátio enquanto a cidade inteira dorme e ninguém repara na porta aberta do fundo.';
const quadro = (id: string, extra = '') => [`== ${id} vivo_quadro | corte 8s | imagem="a.png" ${extra}`, FALA_DE_8S];
const QUEBRA = 'efeito=quebra area="0.3,0.3;0.7,0.3;0.5,0.7" fundo_limpo="f.png"';
/** `n` cenas; a primeira e a última têm nome próprio. `meio` troca a cena do meio. */
function sequencia(n: number, extra = '', meio?: string[]): string[] {
  const nomes = Array.from({ length: n }, (_, i) => (i === 0 ? 'abre_trecho' : i === n - 1 ? 'fecha_trecho' : `passo_${i}`));
  return nomes.flatMap((id, i) => (meio && i === Math.floor(n / 2) ? meio : quadro(id, extra)));
}
const doTrecho = (lista: string[]) => lista.filter((a) => a.includes('abre_trecho') && a.includes('fecha_trecho'));
const sobreGesto = (lista: string[]) => lista.filter((a) => /gesto/i.test(a));

test('T48 item 34: mais de 150 s sem gesto forte avisa com a primeira e a ultima cena do trecho', () => {
  const lista = avisos(sequencia(22));

  assert.equal(doTrecho(lista).length, 1, lista.join(' | '));
});

test('T48 item 34: menos de 150 s sem gesto nao avisa', () => {
  const lista = avisos(sequencia(16));

  assert.deepEqual([...doTrecho(lista), ...sobreGesto(lista)], []);
});

test('T48 item 34: movimento de camera nao conta como gesto', () => {
  assert.equal(doTrecho(avisos(sequencia(22, 'camera="0.3,0.3,1;0.7,0.7,1.5"'))).length, 1);
});

for (const [nome, gesto] of [
  ['quebra', `vivo_quadro | corte 8s | imagem="a.png" ${QUEBRA}`],
  ['chao que cai', 'vivo_quadro | corte 8s | imagem="a.png" efeito=chao_cai area="0.6" recorte="r.png"'],
  ['troca', 'vivo_troca | corte 8s | imagem="a.png" recorte="r.png"'],
  ['aureola', 'vivo_troca | corte 8s | imagem="a.png" recorte="r.png" aureola="0.5,0.3,0.1"'],
]) {
  test(`T48 item 34: ${nome} no meio quebra o trecho em partes de menos de 150 s`, () => {
    const lista = avisos(sequencia(30, '', [`== gesto_do_meio ${gesto}`, FALA_DE_8S]));

    assert.deepEqual([...doTrecho(lista), ...sobreGesto(lista)], []);
  });
}

test('T48 item 34: o gesto so no comeco nao cobre o resto do video', () => {
  const lista = avisos([...quadro('comeca_forte', QUEBRA), ...sequencia(22)]);

  assert.ok(lista.some((a) => a.includes('fecha_trecho') && /gesto/i.test(a)), lista.join(' | '));
});

for (const [tipo, params] of [
  ['ensaio_comparacao', 'esq_titulo="Saber" esq_texto="posso mostrar" dir_titulo="Achar" dir_texto="me parece"'],
  ['ensaio_mapa', 'centro="Juízo" ramos="ouvir;pesar;decidir"'],
]) {
  test(`T48 item 33: ${tipo} no meio avisa com o nome da cena`, () => {
    const lista = avisos([...quadro('antes'), `== cartao_no_meio ${tipo} | 4s | ${params}`, ...quadro('depois')]);

    assert.ok(lista.some((a) => a.includes('cartao_no_meio')), lista.join(' | '));
  });
}

test('T48 item 33: ensaio_encerramento no fim nao avisa', () => {
  const lista = avisos([...quadro('antes'), ...quadro('depois'), '== fecho ensaio_encerramento | 4s | titulo="Fim"']);

  assert.deepEqual(lista.filter((a) => a.includes('fecho')), []);
});

test('T48 itens 32 a 34: outro perfil nao recebe esses avisos', () => {
  const frase = (id: string) => [`== ${id} ensaio_frase | corte 8s | texto="Luz acesa" quando_texto="lanterna"`, FALA_DE_8S.replace('fundo', 'lanterna')];
  const lista = avisos([...frase('abre_trecho'), ...frase('passo_1'), ...frase('passo_2'),
    '== cartao_no_meio ensaio_comparacao | 4s | esq_titulo="Saber" esq_texto="mostrar" dir_titulo="Achar" dir_texto="parecer"',
    ...Array.from({ length: 18 }, (_, i) => frase(`passo_${i + 3}`)).flat(), ...frase('fecha_trecho')], 'ensaio_escuro');

  assert.deepEqual([...doTrecho(lista), ...sobreGesto(lista), ...lista.filter((a) => /cartao_no_meio|slide|cart[aã]o/i.test(a))], []);
});

test('T48 item 39: o exemplo do catalogo usa o termo "Ambição", e nao "Filosofar"', () => {
  const catalogo = JSON.stringify(listarCenasDoPerfil(carregarPerfil('ensaio_vivo').cenas_permitidas));

  assert.match(catalogo, /Ambição/);
  assert.doesNotMatch(catalogo, /Filosofar/);
});

test('T48 item 40: o roteiro de exemplo do perfil passa sem aviso', () => {
  const exemplo = readFileSync(path.join(REPOSITORIO, 'perfis', 'ensaio_vivo', 'exemplo.txt'), 'utf-8');
  const resultado = validarRoteiroContraPerfil(interpretarRoteiro(exemplo), carregarPerfil('ensaio_vivo'), 'sem_voz');

  assert.deepEqual([resultado.erros, resultado.avisos], [[], []]);
});
