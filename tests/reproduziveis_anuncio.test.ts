// T46 comp. 5, 6 e 8: aviso de produto desconhecido, de frase repetida, e os roteiros do REGRAS.md. Sem navegador.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { MODELO, PRODUTOS } from './anuncio_modelo_de_teste.ts';
import { textosEscritos, validarModelo } from './modelo_roteiro_de_teste.ts';
import { lerRegras, roteirosDasRegras } from './reproduziveis_regras_de_teste.ts';

const COM_PRODUTO: [string, string][] = [
  ['venda_gancho', 'texto="Bateu a fome?"'],
  ['venda_oferta', 'marca="Loja" chamada="Venha"'],
  ['venda_feed', 'texto="Sexta chegou."'],
];
const validar = (cena: string) => validarModelo(MODELO, MODELO.roteiro(`== cena_do_teste ${cena}`));
const avisosDe = (r: { avisos: string[] }, padrao: RegExp) => r.avisos.filter((a) => padrao.test(a));
const REPETICAO = /demonstra|repet/i;

for (const [tipo, params] of COM_PRODUTO) {
  test(`T46 comp. 5: produto desconhecido em ${tipo} e aviso, sem recusar; os 9 conhecidos nao avisam`, () => {
    const r = validar(`${tipo} | 3s | ${params} produto=foguete`);

    assert.deepEqual(r.erros, []);
    assert.ok(avisosDe(r, /foguete|produto/).some((a) => a.includes('cena_do_teste')), r.avisos.join(' | '));
    for (const produto of PRODUTOS) {
      assert.deepEqual(avisosDe(validar(`${tipo} | 3s | ${params} produto=${produto}`), /produto/), [], produto);
    }
  });
}

for (const frase of ['Seu cliente / passou direto.', 'É aqui que a venda começa.', 'Anúncios que fazem o cliente parar.']) {
  test(`T46 comp. 8: repetir "${frase}" da demonstracao e aviso, sem recusar`, () => {
    const r = validar(`venda_gancho | 3s | texto="${frase}"`);

    assert.deepEqual(r.erros, []);
    assert.ok(avisosDe(r, REPETICAO).length > 0, r.avisos.join(' | '));
  });
}

test('T46 comp. 8: frase propria, ou so um pedaco de frase da demonstracao, nao avisa', () => {
  for (const frase of ['Sua pizza esfriou na fila?', 'Seu cliente']) {
    assert.deepEqual(avisosDe(validar(`venda_gancho | 3s | texto="${frase}"`), REPETICAO), [], frase);
  }
});

test('T46 comp. 6: o REGRAS.md comeca por com quem o anuncio fala', () => {
  const primeira = lerRegras(MODELO).split('\n').find((l) => l.startsWith('## '));

  assert.match(primeira ?? '', /com quem/i);
});

test('T46 comp. 6: o REGRAS.md tem 4 roteiros inteiros que passam no validar, sem frase da demonstracao e sem preco', () => {
  const roteiros = roteirosDasRegras(MODELO);

  assert.ok(roteiros.length >= 4, `${roteiros.length} roteiros`);
  for (const roteiro of roteiros) {
    const r = validarModelo(MODELO, roteiro);
    assert.equal(interpretarRoteiro(roteiro).perfil, MODELO.perfil);
    assert.deepEqual(r.erros, [], roteiro);
    assert.deepEqual(avisosDe(r, REPETICAO), [], roteiro);
    assert.equal(interpretarRoteiro(roteiro).cenas.at(-1)!.tipo, 'venda_oferta');
    assert.doesNotMatch(textosEscritos(roteiro), /R\$|%|garantid|Cinova/i);
  }
});
