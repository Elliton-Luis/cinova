// T28 comp. 10: os avisos saem e as thumbs são geradas mesmo assim.
import { PASTA_DADOS_TESTE, corLisa, gerarOk, linhasDeAviso, noAcervo, opcao, rodarCli } from './thumbs_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { describe, test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

const obra = corLisa('escura', '0x181818');
const em = (n: number, estilo: string, textos: string) => opcao(n, estilo, `imagem="${obra}" ${textos}`);
const MENOS_DE_3 = /menos de (3|tr[eê]s)|(3|tr[eê]s) op[cç]/i;
const ESTILO_REPETIDO = /(mesmo estilo|estilos? (igua|repetid)|repet|(duas|2) op[cç][oõ]es usam o estilo)/i;
const ULTIMOS_PROJETOS = /(dois|2) (últimos|ultimos) (projetos|vídeos|videos)|(últimos|ultimos) (dois|2)/i;
const TITULO = /t[ií]tulo/i;

test('T28 comp. 5 e 10: menos de 3 opções, dois estilos iguais e lado no cruza dão aviso', async () => {
  const g = await gerarOk([em(1, 'cruza', 'texto="Amém"'), em(2, 'cruza', 'texto="Já era" lado=direita')]);

  assert.match(linhasDeAviso(g.saida), MENOS_DE_3);
  assert.match(linhasDeAviso(g.saida), ESTILO_REPETIDO);
  assert.match(linhasDeAviso(g.saida), /\blado\b/);
});

/** Cria o projeto pela CLI (sem render) e devolve o id e a pasta. */
async function criarProjeto(titulo: string): Promise<{ id: string; pasta: string }> {
  const roteiro = noAcervo(`roteiro_${titulo.replaceAll(' ', '_')}.txt`);
  const cenas = [1, 2, 3].map((n) => `== c${n} ensaio_frase | corte | texto="Ideia ${n}"\numa fala curta`);
  writeFileSync(roteiro, [`titulo: ${titulo}`, 'perfil: ensaio_escuro', 'musica: nenhuma', ...cenas, ''].join('\n'));
  assert.equal(interpretarRoteiro(readFileSync(roteiro, 'utf-8')).titulo, titulo);
  const r = await rodarCli(['criar', '--perfil=ensaio_escuro', `--roteiro=${roteiro}`, '--modo-voz=externo', '--sem-input']);
  assert.equal(r.status, 0, r.saida);
  const id = /Projeto criado: (\S+)/.exec(r.saida)![1];
  return { id, pasta: path.join(PASTA_DADOS_TESTE, /Pasta\s*: (.+)/.exec(r.saida)![1].trim()) };
}

async function thumbsDoProjeto(projeto: { id: string; pasta: string }, linhas: string[]): Promise<string> {
  writeFileSync(path.join(projeto.pasta, 'thumbs.txt'), `${linhas.join('\n')}\n`);
  const r = await rodarCli(['thumbs', projeto.id]);
  assert.equal(r.status, 0, r.saida);
  assert.ok(existsSync(noAcervo('output', 'ensaio_escuro', `${projeto.id}_thumbs`, 'thumb_1.jpg')), r.saida);
  return linhasDeAviso(r.saida);
}

describe('T28 comp. 10: comparação com o título e com os projetos anteriores', () => {
  test('frase igual ao título avisa; o mesmo estilo na thumb_1 dos dois últimos avisa', async () => {
    const um = await criarProjeto('O preço da fama');
    const dois = await criarProjeto('Segundo assunto');
    const tres = await criarProjeto('Terceiro assunto');
    const quatro = await criarProjeto('Quarto assunto');
    const cinco = await criarProjeto('O fim da festa');

    const avisosUm = await thumbsDoProjeto(um, [em(1, 'cruza', 'texto="O preço da fama"')]);
    const avisosDois = await thumbsDoProjeto(dois, [em(1, 'cruza', 'texto="Já era"')]);
    const avisosTres = await thumbsDoProjeto(tres, [em(1, 'cruza', 'texto="Amém"')]);
    const avisosQuatro = await thumbsDoProjeto(quatro, [em(1, 'desmorona', 'texto="Perderam"')]);

    // Os dois anteriores ao cinco são cruza e desmorona: só um repete.
    const avisosCinco = await thumbsDoProjeto(cinco, [em(1, 'desmorona', 'chapeu="O fim da" texto="festa"')]);

    assert.match(avisosCinco, TITULO, 'chapeu + texto é o título');
    assert.doesNotMatch(avisosCinco, ULTIMOS_PROJETOS, 'só um dos dois últimos usou o estilo');
    assert.match(avisosUm, TITULO);
    assert.doesNotMatch(avisosDois, TITULO);
    assert.doesNotMatch(avisosUm, ULTIMOS_PROJETOS, 'o primeiro projeto não tem anteriores');
    assert.match(avisosTres, ULTIMOS_PROJETOS);
    assert.doesNotMatch(avisosQuatro, ULTIMOS_PROJETOS, 'estilo diferente não avisa');
  });
});
