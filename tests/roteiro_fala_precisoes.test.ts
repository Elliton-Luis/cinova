// T32 comp. 9 a 15: as precisões depois da 1ª revisão.
import {
  apagarMaterial, conferirSemApontamento, criar, fonte, gravar, gravarCaso, gravarMaterial, linhas, linhasDaCena,
  montarRoteiro, rodar, semAcento, validar,
} from './roteiro_fala_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { afterEach, describe, test } from 'node:test';

async function conferirErro(transcricao: string, fala: string): Promise<void> {
  const r = await validar(transcricao, fala);
  assert.equal(r.status, 1, r.texto);
  assert.ok(linhasDaCena(r.novas).length > 0, r.texto);
}

describe('T32 comp. 9 e 10: frase e travessao', { concurrency: 4 }, () => {
  for (const ponto of ['.', '?', '!']) {
    test(`T32 comp. 9: "Não${ponto} Não quero." tem duas negacoes`, async () => {
      await conferirErro(`Não${ponto} Não quero.`, 'Não quero.');
    });
  }

  for (const [caso, falado] of [
    ['travessao colado', 'Eu não— quero sair.'],
    ['travessao solto', 'Eu não — quero sair.'],
    ['meia-risca', 'Eu não– quero sair.'],
    ['hifen de corte', 'Eu não-- quero sair.'],
  ]) {
    test(`T32 comp. 10: "não" seguido de ${caso} nao e apagado`, async () => {
      await conferirErro(falado, 'Eu quero sair.');
    });
  }

  test('T32 comp. 10: numero inteiro seguido de hifen nao e apagado', async () => {
    await conferirErro('Foram 45-- lojas fechadas.', 'Foram lojas fechadas.');
  });
});

const IGUAIS: [string, string][] = [
  ['Aberto 24/7 no centro.', 'Aberto vinte e quatro, sete no centro.'],
  ['Saiu às 14h30 de casa.', 'Saiu às catorze horas e trinta de casa.'],
  ['Espere 10-15 dias.', 'Espere 10 a 15 dias.'],
  ['Espere 10-15 dias.', 'Espere dez a quinze dias.'],
  ['Mede 2,5 metros.', 'Mede dois e meio metros.'],
  ['Custa 1,5 milhão ao ano.', 'Custa um milhão e meio ao ano.'],
  ['Vieram 1.500 pessoas.', 'Vieram mil e quinhentas pessoas.'],
  ['Subiu 20% no mês.', 'Subiu vinte por cento no mês.'],
  ['A taxa é 0,05 ao dia.', 'A taxa é zero vírgula zero cinco ao dia.'],
];
const DIFERENTES: [string, string][] = [
  ['Aberto 24/7 no centro.', 'Aberto 24 no centro.'],
  ['Aberto 24/7 no centro.', 'Aberto 24/6 no centro.'],
  ['Saiu às 14h30 de casa.', 'Saiu às 14h45 de casa.'],
  ['Saiu às 14h30 de casa.', 'Saiu às 14h de casa.'],
  ['Espere 10-15 dias.', 'Espere 10 dias.'],
  ['Mede dois e meio metros.', 'Mede dois metros.'],
  ['Custa 1,5 milhão ao ano.', 'Custa um milhão ao ano.'],
  ['Vieram 1.500 pessoas.', 'Vieram 1,5 pessoas.'],
  ['Subiu 20% no mês.', 'Subiu 30% no mês.'],
  ['A taxa é 0,05 ao dia.', 'A taxa é 0,5 ao dia.'],
];

describe('T32 comp. 11: formatos de numero', { concurrency: 4 }, () => {
  for (const [falado, escrito] of IGUAIS) {
    test(`T32 comp. 11: "${falado}" e "${escrito}" sao iguais`, async () => {
      await conferirSemApontamento(falado, escrito);
    });
  }

  for (const [falado, escrito] of DIFERENTES) {
    test(`T32 comp. 11: "${falado}" contra "${escrito}" e erro`, async () => {
      await conferirErro(falado, escrito);
    });
  }
});

test('T32 comp. 12: negacao que some no começo da 2a cena e erro dela, com correcao so dela', async () => {
  const r = await validar('A loja abriu cedo. Não houve fila hoje.', ['A loja abriu cedo.', 'Houve fila hoje.']);

  assert.equal(r.status, 1, r.texto);
  assert.equal(linhasDaCena(r.novas, 'cena_um').length, 0, r.texto);
  const [erro] = linhasDaCena(r.novas, 'cena_dois');
  const correcao = semAcento(erro ?? '').split(/corre[cç]|corrij|escreva/).slice(1).join(' ');
  assert.match(correcao, /nao/, r.texto);
  assert.doesNotMatch(correcao, /loja|abriu|cedo/, r.texto);
});

describe('T32 comp. 13: artigo', { concurrency: 4 }, () => {
  for (const artigo of ['um', 'uma']) {
    test(`T32 comp. 13: "${artigo}" sozinho que some nao e erro de numero`, async () => {
      await conferirSemApontamento(`Chegou ${artigo} aviso na loja.`, 'Chegou aviso na loja.');
    });
  }
});

describe('T32 comp. 14 e 15: ordem da referencia e video sem fala', () => {
  const FALADA = 'O plano não chega ao limite.';
  const SEM_NEGACAO = 'O plano chega ao limite.';
  afterEach(apagarMaterial);

  const validarProjeto = (pasta: string) => rodar(['roteiro', 'validar', path.join(pasta, 'roteiro.txt')]);

  test('T32 comp. 13: o criar nao recusa roteiro com erro de fala', async () => {
    const p = await criar([SEM_NEGACAO], [`--transcricao=${fonte('erro', FALADA)}`]);

    assert.ok(existsSync(p.copia));
  });

  test('T32 comp. 14: roteiro do projeto usa a copia em originais/', async () => {
    const p = await criar([FALADA], [`--transcricao=${fonte('copia', FALADA)}`]);
    gravar(path.join(p.pasta, 'roteiro.txt'), montarRoteiro([SEM_NEGACAO]));

    const r = await validarProjeto(p.pasta);

    assert.equal(r.status, 1, r.texto);
    assert.match(r.texto, /cena_um/);
  });

  test('T32 comp. 14: a copia do projeto vale mais que o material', async () => {
    const p = await criar([SEM_NEGACAO], [`--transcricao=${fonte('vale', SEM_NEGACAO)}`]);
    gravarMaterial(FALADA);

    const r = await validarProjeto(p.pasta);

    assert.equal(r.status, 0, r.texto);
  });

  test('T32 comp. 14: roteiro em projetos/ sem copia nao usa o material', async () => {
    const p = await criar([SEM_NEGACAO]);
    gravarMaterial(FALADA);

    const r = await validarProjeto(p.pasta);
    const plano = await rodar(['plano', p.id]);

    assert.equal(r.status, 0, r.texto);
    assert.deepEqual(linhas(plano.texto).filter((l) => l.includes('cena_um') && /\bnao\b/.test(semAcento(l))), [],
      plano.texto);
  });

  test('T32 comp. 14: --transcricao que nao existe e erro no validar, mesmo com material', async () => {
    const { roteiro } = gravarCaso([SEM_NEGACAO], '');
    gravarMaterial(SEM_NEGACAO);

    const r = await rodar(['roteiro', 'validar', roteiro, '--transcricao=fala_sumida.txt']);

    assert.notEqual(r.status, 0, r.texto);
    assert.match(r.texto, /transcri|fala_sumida/i);
  });

  test('T32 comp. 14: --transcricao que nao existe e erro no criar', async () => {
    const { roteiro } = gravarCaso([SEM_NEGACAO], '');

    const r = await rodar(['criar', '--perfil=ensaio_escuro', `--roteiro=${roteiro}`, '--modo-voz=sem_voz',
      '--sem-input', '--transcricao=fala_sumida.txt']);

    assert.notEqual(r.status, 0, r.texto);
    assert.match(r.texto, /transcri|fala_sumida/i);
    assert.doesNotMatch(r.texto, /Projeto criado/);
  });

  test('T32 comp. 15: video sem fala nao compara', async () => {
    await conferirSemApontamento('Vieram 45 pessoas e não houve fila.', '');
  });

  test('T32 comp. 15: video sem fala nao copia a transcricao', async () => {
    gravarMaterial(FALADA);

    const p = await criar(['']);

    assert.equal(existsSync(p.copia), false);
  });
});

describe('T32 comp. 9: fim de cena e reticencias', { concurrency: 4 }, () => {
  for (const [caso, falado, cenas] of [
    ['negacao', 'A resposta foi não. Não houve acordo.', ['A resposta foi não', 'Não houve acordo.']],
    ['numero', 'O total foi 45. 45 pessoas saíram.', ['O total foi 45', '45 pessoas saíram.']],
  ] as const) {
    test(`T32 comp. 9: ${caso} no fim da cena sem ponto e no começo da outra nao e erro`, async () => {
      await conferirSemApontamento(falado, [...cenas]);
    });
  }

  test('T32 comp. 9: "Não… Não quero." tem duas negacoes', async () => {
    await conferirErro('Não… Não quero.', 'Não quero.');
  });

  test('T32 comp. 9: "Não… Não quero." e igual a "Não. Não quero."', async () => {
    await conferirSemApontamento('Não… Não quero.', 'Não. Não quero.');
  });
});

describe('T32 comp. 11: hora cheia', { concurrency: 4 }, () => {
  for (const [falado, escrito] of [
    ['14h00', '14h'], ['14h', '14h00'], ['14h00', 'catorze horas'],
    ['catorze horas', '14h00'], ['14h', 'catorze horas'], ['catorze horas', '14h'],
  ]) {
    test(`T32 comp. 11: "${falado}" e "${escrito}" sao iguais`, async () => {
      await conferirSemApontamento(`Saiu às ${falado} de casa.`, `Saiu às ${escrito} de casa.`);
    });
  }
});
