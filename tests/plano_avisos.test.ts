// T15 comp. 3 e 4: avisos embaixo da tabela. Os perfis de teste vivem numa cópia do repositório, e cada aviso
// é o que um perfil mostra a mais que o outro, sem depender do texto exato.
import { cli, conferirDuracaoTotal, gravarRoteiro, linhaDaCena } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { after, before, describe, test } from 'node:test';
import { copiarRepositorio } from './copia_do_repositorio.ts';

let copia: ReturnType<typeof copiarRepositorio>;

function criarPerfilDeTeste(id: string, extras: Record<string, unknown>): void {
  const perfis = path.join(copia.raiz, 'perfis');
  const perfil = JSON.parse(readFileSync(path.join(perfis, 'ensaio_escuro', 'perfil.json'), 'utf-8'));
  delete perfil.ritmo;
  delete perfil.avisa_comeco;
  mkdirSync(path.join(perfis, id));
  writeFileSync(path.join(perfis, id, 'perfil.json'), JSON.stringify({ ...perfil, id, ...extras }));
}

before(() => {
  copia = copiarRepositorio({ comDependencias: true });
  criarPerfilDeTeste('teste_nada', {});
  criarPerfilDeTeste('teste_ritmo', { ritmo: { min_s: 5, max_s: 14 } });
  criarPerfilDeTeste('teste_comeco', { avisa_comeco: true });
});
after(() => copia.apagar());

let contador = 0;

async function planejar(perfil: string, pasta: string, cenas: string[], cabecalho: string[]): Promise<string> {
  const roteiro = gravarRoteiro(`${pasta}/${perfil}`, cenas, cabecalho, perfil);
  const saida = await cli(['plano', roteiro], { raiz: copia.raiz, dubles: ['plano_sem_render_duble.ts'] });
  return saida.replaceAll(perfil, 'P');
}

/** As linhas que só o perfil pedido mostra. */
async function avisosAMais(perfil: string, cenas: string[], cabecalho: string[] = []): Promise<string> {
  const pasta = `caso${++contador}`;
  const [com, sem] = await Promise.all([perfil, 'teste_nada'].map((p) => planejar(p, pasta, cenas, cabecalho)));
  const linhasSem = new Set(sem.split(/\r?\n/));
  return com.split(/\r?\n/).filter((l) => l.trim() && !linhasSem.has(l)).join('\n');
}

const RITMO = ([['curta_um', 4], ['min_dois', 5], ['max_tres', 14], ['longa_quatro', 15]] as const)
  .map(([id, s]) => `== ${id} ensaio_frase | ${s}s | texto="Ideia"`);

test('T15 comp. 3: cenas fora de 5 a 14 s saem no aviso; 5 e 14 nao saem', async () => {
  const avisos = await avisosAMais('teste_ritmo', RITMO);

  assert.match(avisos, /curta_um/);
  assert.match(avisos, /longa_quatro/);
  assert.doesNotMatch(avisos, /min_dois|max_tres/);
});

test('T15 comp. 3: sem ritmo no perfil, o plano traz a duracao total e os avisos do validar embaixo da tabela', async () => {
  const saida = await planejar('teste_nada', 'validar', RITMO.slice(0, 2), []);

  const aviso = 'O perfil "P" recomenda ao menos 3 cenas (atual: 2).';
  assert.ok(saida.includes(aviso), saida);
  assert.ok(saida.indexOf(aviso) > saida.indexOf(linhaDaCena(saida, 'min_dois')), saida);
  conferirDuracaoTotal(saida, 9);
});

const primeira = (fala: string, segundos = 6): string[] =>
  [`== ini_a ensaio_frase | ${segundos}s | texto="Ideia"`, fala, '== fim_b ensaio_frase | 6s | texto="Fim"', 'O preço subiu'];

describe('T15 comp. 4: comeco forte', { concurrency: true }, () => {
  for (const fala of ['Olá, pessoal', 'Oi, tudo certo', 'Bem-vindo ao canal', 'Neste vídeo vamos ver juros',
    'Hoje eu vou falar de juros', 'Meu nome é Ana']) {
    test(`T15 comp. 4: primeira fala "${fala}" gera aviso`, async () => {
      assert.notEqual(await avisosAMais('teste_comeco', primeira(fala)), '');
    });
  }

  test('T15 comp. 4: palavra que so comeca com as letras "oi" nao gera aviso', async () => {
    assert.equal(await avisosAMais('teste_comeco', primeira('Oitenta por cento das famílias devem')), '');
  });

  test('T15 comp. 4: saudacao no meio da primeira fala ou na segunda cena nao gera aviso', async () => {
    const cenas = [...primeira('O gerente disse olá ao risco').slice(0, 2),
      '== fim_b ensaio_frase | 6s | texto="Fim"', 'Olá, pessoal'];

    assert.equal(await avisosAMais('teste_comeco', cenas), '');
  });

  test('T15 comp. 4: primeira cena com 10 s nao gera aviso e com 11 s gera', async () => {
    const cenas = (s: number) => [`== ini_a ensaio_frase | ${s}s | texto="Ideia"`, '== fim_b ensaio_frase | 6s | texto="Fim"'];

    assert.equal(await avisosAMais('teste_comeco', cenas(10)), '');
    assert.notEqual(await avisosAMais('teste_comeco', cenas(11)), '');
  });

  test('T15 comp. 4: segunda cena longa nao e o comeco', async () => {
    const cenas = ['== ini_a ensaio_frase | 6s | texto="Ideia"', '== fim_b ensaio_frase | 12s | texto="Fim"'];

    assert.equal(await avisosAMais('teste_comeco', cenas), '');
  });

  test('T15 comp. 4: projeto em outro idioma nao recebe o aviso', async () => {
    assert.equal(await avisosAMais('teste_comeco', primeira('Olá, pessoal', 11), ['idioma: es-es']), '');
  });

  test('T15 comp. 4: idioma pt-br escrito no cabecalho recebe o aviso', async () => {
    assert.notEqual(await avisosAMais('teste_comeco', primeira('OLÁ, pessoal'), ['idioma: pt_BR']), '');
  });
});
