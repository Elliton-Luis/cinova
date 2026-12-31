// T49 itens 15 e 17: a repetição entre projetos e o `referencia efeitos`, pela CLI. Sem render.
import { apagarProjetos, arquivoDeRoteiro, cli, criarVideo, type Video } from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { LEVA2 } from './efeitos_leva2_de_teste.ts';
import { comEfeito, nomeDoParametro, TODOS } from './efeitos_vivo_de_teste.ts';

beforeEach(apagarProjetos);

const video = (titulo: string, efeito?: string): Video => ({
  titulo,
  cenas: ['a', 'b', 'c'].map((id, i) => `== ${id} vivo_quadro | 8s | ${i === 1 && efeito ? comEfeito(efeito) : 'imagem="obra.png"'}`),
});
const criar = (titulo: string, dia: number, efeito?: string, perfil = 'ensaio_vivo') => criarVideo(video(titulo, efeito), dia, perfil);

/** Os avisos do `validar` de um vídeo novo com lanterna que falam dela. */
function sobreLanterna(): string[] {
  const texto = ['titulo: Novo', 'perfil: ensaio_vivo', 'fps: 12', 'musica: nenhuma', ...video('Novo', 'lanterna').cenas, ''].join('\n');
  const r = cli('roteiro', 'validar', arquivoDeRoteiro(texto), '--perfil=ensaio_vivo', '--sem-voz');
  assert.equal(r.status, 0, r.saida);
  return r.saida.split(/\r?\n/).filter((l) => /aviso/i.test(l) && /\blanterna\b/.test(l) && !/não existe/.test(l));
}

test('T49 item 15: sem projeto anterior nao avisa', () => {
  assert.deepEqual(sobreLanterna(), []);
});

for (const [nome, dia] of [['no mais recente', 2], ['no segundo mais recente', 1]] as const) {
  test(`T49 item 15: o efeito ${nome} avisa sem recusar`, () => {
    criar('Antigo com o efeito', dia, 'lanterna');
    criar('Outro', dia === 2 ? 1 : 2);

    assert.equal(sobreLanterna().length, 1);
  });
}

test('T49 item 15: o terceiro projeto mais recente nao conta', () => {
  criar('Antigo com o efeito', 1, 'lanterna');
  criar('Dois', 2);
  criar('Tres', 3);

  assert.deepEqual(sobreLanterna(), []);
});

test('T49 item 15: projeto de outro perfil nao conta', () => {
  criarVideo({ titulo: 'Outro perfil', cenas: ['== a ensaio_frase | 3s | texto="A lanterna" efeito=lanterna'] }, 1, 'ensaio_escuro');

  assert.deepEqual(sobreLanterna(), []);
});

const referencia = (perfil: string) => cli('referencia', 'efeitos', `--perfil=${perfil}`);

for (const [nome, pede] of Object.entries(TODOS)) {
  test(`T49 item 17: referencia efeitos lista ${nome} com uma linha pronta`, () => {
    const { status, saida } = referencia('ensaio_vivo');

    assert.equal(status, 0, saida);
    const linha = saida.split(/\r?\n/).find((l) => new RegExp(`efeito=${nome}\\b`).test(l));
    assert.ok(linha, `sem a linha de ${nome}:\n${saida.slice(0, 600)}`);
    for (const p of pede) assert.ok(linha.includes(`${nomeDoParametro(p)}=`), linha);
  });
}

for (const nome of [...Object.keys(TODOS), ...Object.keys(LEVA2)]) {
  test(`T49 item 17: a linha pronta de ${nome} passa inteira pelo parser do roteiro`, () => {
    const { saida } = referencia('ensaio_vivo');
    const pronta = saida.split(/\r?\n/).find((l) => new RegExp(`pronto:.*efeito=${nome}\\b`).test(l))?.replace(/^\s*pronto:\s*/, '');
    assert.ok(pronta, `sem a linha de ${nome}`);
    const texto = ['titulo: Pronto', 'perfil: ensaio_vivo', 'musica: nenhuma', pronta, 'A ambição sobe os degraus sem olhar para trás.', ''].join('\n');
    const roteiro = interpretarRoteiro(texto);
    const { erros } = validarRoteiroContraPerfil(roteiro, carregarPerfil('ensaio_vivo'));

    assert.deepEqual(erros, [], pronta);
    assert.equal(roteiro.cenas[0].params.efeito, nome, pronta);
    for (const [, parametro] of pronta.matchAll(/(\w+)=/g)) assert.ok(roteiro.cenas[0].params[parametro] !== undefined, `${parametro} se perdeu: ${pronta}`);
  });
}

test('T49 item 17: perfil sem efeitos recebe mensagem clara', () => {
  const { saida } = referencia('ensaio_escuro');

  assert.match(saida, /(n[aã]o tem|sem|nenhum)[^\n]*efeito/i);
  assert.doesNotMatch(saida, /efeito=/);
});
