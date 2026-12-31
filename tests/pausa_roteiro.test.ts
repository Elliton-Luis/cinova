// T48 comp. 1, 7 e 25: o que o validar recusa e o que ele só avisa sobre a pausa.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';

/** Erros e avisos; a recusa pode vir do parser (exceção) ou do validar. */
function validar(cenas: string[], perfil = 'ensaio_escuro', tipo = 'ensaio_frase', params = 'texto="Ideia"') {
  const linhas = cenas.map((c, i) => `== cena_${i} ${tipo} | ${c.split('|')[0]} | ${params} ${c.split('|')[1] ?? ''}`);
  const texto = ['titulo: P', `perfil: ${perfil}`, 'musica: nenhuma', ...linhas, ''].join('\n');
  try {
    return validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil(perfil), 'sem_voz');
  } catch (e) {
    return { valido: false, erros: [(e as Error).message], avisos: [] as string[] };
  }
}
const sobrePausa = (avisos: string[]) => avisos.filter((a) => /pausa/i.test(a));

for (const valor of ['0.5', '2', '4']) {
  test(`T48 comp. 1: pausa=${valor} e aceita`, () => {
    assert.deepEqual(validar([`5s|pausa=${valor}`]).erros, []);
  });
}

for (const valor of ['0.4', '4.1', '0', '-1', '""', 'muito']) {
  test(`T48 comp. 1: pausa=${valor} e erro que cita a cena e a faixa`, () => {
    const { erros } = validar(['5s|', `5s|pausa=${valor}`]);
    const erro = erros.find((e) => /pausa/i.test(e));

    assert.ok(erro, `sem erro de pausa: ${erros.join(' | ')}`);
    assert.match(erro, /cena_1/);
    assert.match(erro, /0[,.]5/);
    assert.match(erro, /\b4\b/);
  });
}

test('T48 comp. 1: a pausa vale em outro perfil, com a mesma recusa', () => {
  assert.deepEqual(validar(['5s|pausa=2'], 'documentario_escuro', 'doc_abertura', 'titulo="Um"').erros, []);
  assert.ok(validar(['5s|pausa=9'], 'documentario_escuro', 'doc_abertura', 'titulo="Um"').erros.some((e) => /pausa/i.test(e)));
});

test('T48 comp. 7: poucas pausas e pausa de 2,5 s nao avisam', () => {
  const r = validar(['10s|pausa=2.5', '10s|pausa=2']);

  assert.deepEqual(r.erros, []);
  assert.deepEqual(sobrePausa(r.avisos), []);
});

test('T48 comp. 7: pausa acima de 2,5 s avisa sem recusar', () => {
  const r = validar(['20s|pausa=2.6']);

  assert.deepEqual(r.erros, []);
  assert.ok(sobrePausa(r.avisos).length > 0, r.avisos.join(' | '));
});

/** Os avisos sobre pausa de um vídeo de cenas iguais, com pausa nas primeiras `pausas`. */
function avisosDePausa(cenas: number, segundos: number, pausas: number): string[] {
  const r = validar(Array.from({ length: cenas }, (_, i) => `${segundos}s|${i < pausas ? 'pausa=1' : ''}`));
  assert.deepEqual(r.erros, []);
  return sobrePausa(r.avisos);
}

test('T48 comp. 29: 2 pausas nao avisam, mesmo em video curto', () => {
  assert.deepEqual(avisosDePausa(3, 3, 2), []);
});

test('T48 comp. 29: a terceira pausa avisa sem recusar', () => {
  assert.ok(avisosDePausa(8, 8, 3).length > 0);
});

test('T48 comp. 29: em video de 4,5 minutos, 3 pausas nao avisam e a quarta avisa', () => {
  assert.deepEqual(avisosDePausa(9, 30, 3), []);
  assert.ok(avisosDePausa(9, 30, 4).length > 0);
});

/** Avisos que citam a cena do ensaio_vivo e falam do tempo dela. */
function avisosDeCenaLonga(opcoes: string, fala = '', modo: 'sem_voz' | 'externo' = 'sem_voz', extra = ''): string[] {
  const roteiro = `titulo: P\nperfil: ensaio_vivo\nmusica: nenhuma\n== cena_longa vivo_quadro | ${opcoes} | imagem="a.png" ${extra}\n${fala}\n`;
  const r = validarRoteiroContraPerfil(interpretarRoteiro(roteiro), carregarPerfil('ensaio_vivo'), modo);
  assert.deepEqual(r.erros, []);
  return r.avisos.filter((a) => a.includes('cena_longa') && /\d\s?s\b|ritmo|divida/i.test(a));
}
const palavras = (n: number) => Array.from({ length: n }, () => 'palavra').join(' ');

test('T48 comp. 31: cena do ensaio_vivo de 10 s avisa; de 9 s nao avisa', () => {
  assert.ok(avisosDeCenaLonga('10s').length > 0);
  assert.deepEqual(avisosDeCenaLonga('9s'), []);
});

test('T48 comp. 31: fala de mais de 9 s avisa; fala curta nao avisa', () => {
  assert.ok(avisosDeCenaLonga('', palavras(40), 'externo').length > 0);
  assert.deepEqual(avisosDeCenaLonga('', palavras(10), 'externo'), []);
});

test('T48 comp. 31: a pausa nao entra na conta dos 9 s', () => {
  assert.deepEqual(avisosDeCenaLonga('8s', '', 'sem_voz', 'pausa=2.5'), []);
});

/** A mensagem da recusa do roteiro com essa linha de cena, ou '' se ele é aceito. */
function recusa(cabecalhoDaCena: string): string {
  const roteiro = `titulo: P\nperfil: ensaio_escuro\nmusica: nenhuma\n${cabecalhoDaCena}\n`;
  try {
    return validarRoteiroContraPerfil(interpretarRoteiro(roteiro), carregarPerfil('ensaio_escuro')).erros.join(' | ');
  } catch (e) {
    return (e as Error).message;
  }
}

for (const [nome, linha, chave] of [
  ['pausa no meio', '== c1 ensaio_frase | pausa=2 | texto="Ideia"', 'pausa'],
  ['pausa com duracao', '== c1 ensaio_frase | corte 5s pausa=2 | texto="Ideia"', 'pausa'],
  ['um so |', '== c1 ensaio_frase | texto="Ideia"', 'texto'],
  ['outro nome=valor', '== c1 ensaio_frase | chapeu="Um" | texto="Ideia"', 'chapeu'],
]) {
  test(`T48 comp. 25: ${nome} antes do segundo | e erro que mostra a forma certa`, () => {
    const erro = recusa(linha);
    const semALinhaLida = erro.replace(linha, '');

    assert.match(semALinhaLida, new RegExp(`\\|[^|\\n]*\\|[^|\\n]*${chave}=|segundo`, 'i'), erro || 'o roteiro foi aceito');
  });
}

test('T48 comp. 25: depois do segundo |, com ou sem opcoes, a pausa passa', () => {
  assert.equal(recusa('== c1 ensaio_frase | corte 5s | texto="Ideia" pausa=2'), '');
  assert.equal(recusa('== c1 ensaio_frase | | texto="Ideia" pausa=2'), '');
});
