// T46 item 21: o `validar` e o `topo` da tela do lançamento. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { MODELO } from './lancamento_de_teste.ts';
import { validarModelo } from './modelo_roteiro_de_teste.ts';

const validar = (naTela: string, noResultado: string) => validarModelo(MODELO, MODELO.roteiro([
  `== a lanca_tela | 3s | produto="Loja" titulo="Pedidos." itens="Ana|Corte;Bruno|Barba" ${naTela}`,
  `== b lanca_resultado | 3s | titulo="Pronto." itens="Ana|Corte;Bruno|Barba" ${noResultado}`,
].join('\n')));
const ABAS = 'topo="Abertos;Na cozinha;Prontos"';

test('T46 item 21: topo diferente entre lanca_tela e lanca_resultado e aviso, sem recusar', () => {
  for (const [tela, resultado] of [[ABAS, ''], ['', 'topo=nenhum'], [ABAS, 'topo="Abertos;Prontos"']]) {
    const r = validar(tela, resultado);

    assert.deepEqual(r.erros, [], `${tela} / ${resultado}`);
    assert.ok(r.avisos.some((a) => /\btopo\b/.test(a)), `${tela} / ${resultado}: ${r.avisos.join(' | ')}`);
  }
});

test('T46 item 21: topo igual nas duas cenas nao avisa, e ausente e igual a semana', () => {
  for (const [tela, resultado] of [['', ''], ['topo=semana', ''], [ABAS, ABAS], ['topo=nenhum', 'topo=nenhum']]) {
    const r = validar(tela, resultado);

    assert.deepEqual(r.erros, []);
    assert.deepEqual(r.avisos.filter((a) => /\btopo\b/.test(a)), [], `${tela} / ${resultado}`);
  }
});

test('o aviso sugere o valor como foi escrito, entre aspas quando tem espaco ou ";"', () => {
  for (const [escrito, sugestao] of [
    [ABAS, ABAS],
    ['topo="Marcar horário"', 'topo="Marcar horário"'],
    ['topo="A;B"', 'topo="A;B"'],
    ['topo=Nenhum', 'topo=Nenhum'],
  ]) {
    const r = validar(escrito, '');

    assert.ok(r.avisos.some((a) => a.includes(`Escreva ${sugestao} em todas.`)), `${escrito}: ${r.avisos.join(' | ')}`);
  }
});
