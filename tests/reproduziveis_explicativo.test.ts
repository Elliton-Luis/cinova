// T46 comp. 2 e 4: o aviso de `tema_do_desenho` e os roteiros do REGRAS.md do explicativo. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { DESENHOS, MODELO } from './explicativo_de_teste.ts';
import { validarModelo } from './modelo_roteiro_de_teste.ts';
import { lerRegras, roteirosDasRegras } from './reproduziveis_regras_de_teste.ts';

const LISTA = 'desenhos="pessoa;celular;documento"';
const CENAS: [string, string][] = [
  ['explica_pergunta', 'texto="E agora?"'],
  ['explica_mapa', LISTA],
  ['explica_etapa', `${LISTA} numero=1 titulo="Passo"`],
  ['explica_acao', 'marca="Loja" acao="Venha"'],
];
const validar = (temas: (string | null)[]) => {
  const linhas = CENAS.map(([tipo, params], i) =>
    `== c${i} ${tipo} | 3s | ${params}${temas[i] ? ` tema_do_desenho=${temas[i]}` : ''}`);
  return validarModelo(MODELO, MODELO.roteiro(linhas.join('\n')));
};
const avisosDoTema = (r: { avisos: string[] }) => r.avisos.filter((a) => a.includes('tema_do_desenho'));

for (const [i, [tipo]] of CENAS.entries()) {
  test(`T46 comp. 2: tema_do_desenho que falta so em ${tipo} e aviso, sem recusar`, () => {
    const r = validar(CENAS.map((_, j) => (j === i ? null : 'saude')));

    assert.deepEqual(r.erros, []);
    assert.ok(avisosDoTema(r).length > 0, r.avisos.join(' | '));
  });
}

test('T46 comp. 2: tema_do_desenho em todas as cenas, ou em nenhuma, nao gera aviso', () => {
  for (const tema of ['saude', null]) assert.deepEqual(avisosDoTema(validar(CENAS.map(() => tema))), [], String(tema));
});

test('T46 comp. 1: valor desconhecido de tema_do_desenho nao e erro', () => {
  assert.deepEqual(validar(CENAS.map(() => 'xyz')).erros, []);
});

test('T46 comp. 4: o REGRAS.md tem a tabela com os desenhos novos e 3 roteiros de ramos diferentes que passam no validar', () => {
  const regras = lerRegras(MODELO);
  const tabela = regras.split('\n').filter((l) => l.trimStart().startsWith('|')).join('\n');
  const roteiros = roteirosDasRegras(MODELO);

  assert.deepEqual(DESENHOS.slice(10).filter((d) => !tabela.includes(d)), [], 'desenho novo fora da tabela');
  assert.ok(roteiros.length >= 3, `${roteiros.length} roteiros`);
  assert.equal(new Set(roteiros.map((r) => interpretarRoteiro(r).titulo)).size, roteiros.length);
  for (const roteiro of roteiros) {
    assert.equal(interpretarRoteiro(roteiro).perfil, MODELO.perfil);
    assert.deepEqual(validarModelo(MODELO, roteiro).erros, [], roteiro);
    assert.doesNotMatch(roteiro, /R\$|%|garantid/i);
  }
});
