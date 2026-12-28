// T32 comp. 2 e 3: negação e número diferentes da fala são erro.
import {
  conferirSemApontamento, conferirUmErro, lerTexto, linhasDaCena, montarRoteiro, semAcento, validar,
} from './roteiro_fala_de_teste.ts';
import assert from 'node:assert/strict';
import { describe, test } from 'node:test';

const NEGACOES = ['não', 'nunca', 'nem', 'nenhum', 'nenhuma', 'ninguém', 'nada', 'sem', 'jamais'];
const COM = (palavra: string) => `O plano ${palavra} chega ao limite.`;
const SEM = 'O plano chega ao limite.';

describe('T32 comp. 2: cada negacao', { concurrency: 4 }, () => {
  for (const negacao of NEGACOES) {
    test(`T32 comp. 2: "${negacao}" que some do roteiro e erro`, async () => {
      await conferirUmErro(COM(negacao), SEM, negacao);
    });

    test(`T32 comp. 2: "${negacao}" que sobra no roteiro e erro`, async () => {
      await conferirUmErro(SEM, COM(negacao), negacao);
    });
  }

  for (const [falada, escrita] of [['nunca', 'jamais'], ['nem', 'sem'], ['ninguém', 'nada'], ['não', 'nem']]) {
    test(`T32 comp. 2: "${falada}" trocado por "${escrita}" e erro`, async () => {
      const r = await validar(COM(falada), COM(escrita));

      assert.equal(r.status, 1, r.texto);
      assert.ok(linhasDaCena(r.novas).some((l) => semAcento(l).includes(semAcento(falada))), r.texto);
    });
  }

  test('T32 comp. 2: negacao que muda de lugar e erro', async () => {
    const r = await validar('Ele não vendeu e lucrou bastante.', 'Ele vendeu e não lucrou bastante.');

    assert.equal(r.status, 1, r.texto);
  });
});

const IGUAIS: [string, string][] = [
  ['45', 'quarenta e cinco'], ['quarenta e cinco', '45'], ['100', 'cem'], ['120', 'cento e vinte'],
  ['2026', 'dois mil e vinte e seis'], ['13', 'treze'],
];
const DIFERENTES: [string, string, string][] = [
  ['digito que some', 'Foram 45 lojas fechadas.', 'Foram lojas fechadas.'],
  ['digito que sobra', 'Foram lojas fechadas.', 'Foram 45 lojas fechadas.'],
  ['digito que muda', 'Foram 45 lojas fechadas.', 'Foram 46 lojas fechadas.'],
  ['extenso que some', 'Foram treze lojas fechadas.', 'Foram lojas fechadas.'],
  ['extenso que sobra', 'Foram lojas fechadas.', 'Foram treze lojas fechadas.'],
  ['extenso que muda', 'Foram quarenta e cinco lojas.', 'Foram quarenta e seis lojas.'],
  ['dezena sem a unidade', 'Foram quarenta e cinco lojas.', 'Foram quarenta lojas.'],
  ['extenso contra outro digito', 'Foram doze lojas fechadas.', 'Foram 13 lojas fechadas.'],
];

describe('T32 comp. 3: numeros', { concurrency: 4 }, () => {
  for (const [falado, escrito] of IGUAIS) {
    test(`T32 comp. 3: "${falado}" e "${escrito}" sao iguais`, async () => {
      await conferirSemApontamento(`Foram ${falado} lojas fechadas.`, `Foram ${escrito} lojas fechadas.`);
    });
  }

  for (const [caso, falado, escrito] of DIFERENTES) {
    test(`T32 comp. 3: ${caso} e erro`, async () => {
      const r = await validar(falado, escrito);

      assert.equal(r.status, 1, r.texto);
      assert.ok(linhasDaCena(r.novas).length > 0, r.texto);
    });
  }
});

test('T32 comp. 6: a linha do erro mostra a cena, o trecho falado e o trecho escrito', async () => {
  const r = await validar('O preço sobe mas não chega ao limite.', 'O preço sobe mas chega ao limite.');

  const erro = semAcento(linhasDaCena(r.novas)[0] ?? '');
  assert.match(erro, /nao/, r.texto);
  assert.ok(erro.split('chega').length - 1 >= 2, `esperava o trecho falado e o escrito:\n${r.texto}`);
});

test('T32 comp. 6: o erro aponta a cena em que esta, e nao a outra', async () => {
  const r = await validar('A loja abriu cedo. O preço não baixou hoje.', ['A loja abriu cedo.', 'O preço baixou hoje.']);

  assert.equal(r.status, 1, r.texto);
  assert.equal(linhasDaCena(r.novas, 'cena_dois').length, 1, r.texto);
  assert.equal(linhasDaCena(r.novas, 'cena_um').length, 0, r.texto);
});

test('T32 nunca: o validar nao corrige o roteiro', async () => {
  const r = await validar('O plano não chega ao limite.', SEM);

  assert.equal(r.status, 1, r.texto);
  assert.equal(lerTexto(r.roteiro), montarRoteiro([SEM]));
});
