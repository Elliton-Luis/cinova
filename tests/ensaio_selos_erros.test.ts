// T26 comp. 7 e 14: o que o `validar` e o `criar` recusam, com o nome da cena.
import { PASTA_DADOS_TESTE, PRINT, fala, gravarCor, logo, noAcervo, print, roteiroDe, validar } from './ensaio_selos_de_teste.ts';
import './remotion_duble.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';

const { criarProjeto } = await import('../engine/ciclo/orquestrador.ts');
gravarCor(noAcervo('assets', 'imagens', 'do_acervo.png'), '0xFF00FF');
gravarCor(path.join(path.dirname(PASTA_DADOS_TESTE), `fora_${path.basename(PASTA_DADOS_TESTE)}.png`), '0xFF00FF');
const FORA = `fora_${path.basename(PASTA_DADOS_TESTE)}.png`;

const errosDe = (...selos: string[]) => validar([{ id: 'cena_do_erro', selos, falas: fala('veja agora') }]).erros;

const RECUSADOS: [string, string[]][] = [
  ['imagem que nao existe', ['imagem="originais/selos/sumida.png" quando="veja"']],
  ['logo que nao existe', ['logo=zzzz quando="veja"']],
  ['lugar desconhecido', [print('veja', 'lugar=baixo_esquerda')]],
  ['mais de 2 selos', [print('veja'), print('agora'), logo('netflix', 'veja')]],
  ['sem imagem nem logo', ['quando="veja"']],
  ['imagem e logo juntos', [`imagem="${PRINT}" logo=netflix quando="veja"`]],
  ['imagem subindo de pasta', [`imagem="../${FORA}" quando="veja"`]],
  ['imagem subindo de dentro de originais', [`imagem="originais/../../${FORA}" quando="veja"`]],
  ['imagem com caminho absoluto', [`imagem="${noAcervo(PRINT).replaceAll('\\', '/')}" quando="veja"`]],
  ['imagem de endereco da rede', ['imagem="https://exemplo.invalid/a.png" quando="veja"']],
  ['logo com caminho', ['logo=../imagens/do_acervo quando="veja"']],
];

test('T26 comp. 14: o validar recusa e diz o nome da cena', async (t) => {
  for (const [nome, selos] of RECUSADOS) {
    await t.test(nome, () => {
      const erros = errosDe(...selos);

      assert.ok(erros.some((e) => e.includes('cena_do_erro')), erros.join('\n') || 'nenhum erro');
    });
  }
});

test('T26 comp. 7 e 14: ate 2 selos validos passam, com imagem do projeto ou do acervo', () => {
  assert.deepEqual(errosDe(print('veja'), logo('netflix', 'agora')), []);
  assert.deepEqual(errosDe('imagem="assets/imagens/do_acervo.png" quando="veja"'), []);
});

test('T26 comp. 14: logo que nao existe lista ate 3 nomes parecidos', () => {
  const erro = errosDe('logo=netflx quando="veja"').join('\n');

  const sugeridos: string[] = erro.match(/netflix(_um|_dois|_tres|_quatro)?/g) ?? [];
  assert.ok(sugeridos.includes('netflix') && sugeridos.length <= 3, erro || 'nenhum erro');
});

test('T26 comp. 14: o criar recusa o selo errado e diz o nome da cena', async () => {
  const roteiroTexto = roteiroDe([{ id: 'cena_do_erro', selos: ['logo=zzzz quando="veja"'], falas: fala('veja agora') }]);

  await assert.rejects(criarProjeto({ roteiroTexto, modoVoz: 'externo', consumirInput: false, autoAvancarPrevia: false }),
    /cena_do_erro/);
});

test('T26 comp. 14: o criar aceita o roteiro com logo valido', async () => {
  const roteiroTexto = roteiroDe([{ selos: [logo('netflix', 'veja')], falas: fala('veja agora') }]);

  await criarProjeto({ roteiroTexto, modoVoz: 'externo', consumirInput: false, autoAvancarPrevia: false });
});
