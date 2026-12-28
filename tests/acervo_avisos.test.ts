// T14 comp. 8: `validar` e `criar` avisam a repetição sem recusar.
import {
  apagarProjetos, arquivoDeRoteiro, cenaComImagem, cenaDeFrase, cli, criarVideo, gravarIndice, imagem, musica,
  textoDoIndice, textoDoVideo, type Video,
} from './acervo_de_teste.ts';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import { beforeEach, test } from 'node:test';

const alvo = imagem('alvo');
const nova = imagem('nova');
const faixa = musica('faixa_velha');
gravarIndice([alvo, nova, faixa]);

beforeEach(apagarProjetos);

const IMAGEM_REPETIDA = /A imagem "[^"]*alvo[^"]*" já apareceu em "[^"]*(Video antigo|video_antigo)[^"]*"\./;
const MUSICA_REPETIDA = /A música "[^"]*faixa_velha[^"]*" já apareceu em "[^"]*(Video antigo|video_antigo)[^"]*"\./;
const ABERTURA_REPETIDA = /aviso.*(entrada|primeira cena|abertura)/i;

const comImagem = (titulo: string, foto = alvo, trilha?: typeof faixa): Video =>
  ({ titulo, cenas: [cenaComImagem('a', foto)], musica: trilha });
const comAbertura = (titulo: string, entrada: string): Video =>
  ({ titulo, cenas: [cenaDeFrase('a', entrada), cenaDeFrase('b', 'corte'), cenaDeFrase('c', 'corte')] });

function validar(v: Video): string {
  return validarArquivo(arquivoDeRoteiro(textoDoVideo(v)));
}

function validarArquivo(arquivo: string): string {
  const r = cli('roteiro', 'validar', arquivo);
  assert.equal(r.status, 0, r.saida);
  return r.saida;
}

test('T14 comp. 8: validar avisa a imagem e a musica repetidas, sem recusar nem gravar no indice', () => {
  criarVideo(comImagem('Video antigo', alvo, faixa), 1);
  const antes = textoDoIndice();

  const saida = validar(comImagem('Video novo', alvo, faixa));

  assert.match(saida, IMAGEM_REPETIDA);
  assert.match(saida, MUSICA_REPETIDA);
  assert.equal(textoDoIndice(), antes);
});

test('T14 comp. 8: criar avisa a imagem e a musica repetidas e cria o projeto', () => {
  criarVideo(comImagem('Video antigo', alvo, faixa), 1);

  const criado = criarVideo(comImagem('Video novo', alvo, faixa), 2);

  assert.match(criado.saida, IMAGEM_REPETIDA);
  assert.match(criado.saida, MUSICA_REPETIDA);
  assert.ok(existsSync(criado.roteiro));
});

test('T14 comp. 7 e 8: imagem e musica novas nao geram aviso', () => {
  criarVideo(comImagem('Video antigo', alvo, faixa), 1);

  const saida = validar(comImagem('Video novo', nova));

  assert.doesNotMatch(saida, /já apareceu/);
});

test('T14 comp. 7: o projeto atual nao conta no validar nem no criar', () => {
  const criado = criarVideo(comImagem('Video unico', alvo, faixa), 1);

  assert.doesNotMatch(criado.saida, /já apareceu/);
  assert.doesNotMatch(validarArquivo(criado.roteiro), /já apareceu/);
});

test('T14 comp. 7: sem o projeto atual, o sexto mais recente entra nos 5', () => {
  criarVideo(comImagem('Video antigo'), 1);
  for (const dia of [2, 3, 4, 5]) criarVideo(comImagem(`Meio ${dia}`, nova), dia);
  const atual = criarVideo(comImagem('Atual'), 6);

  assert.match(validarArquivo(atual.roteiro), IMAGEM_REPETIDA);
  assert.doesNotMatch(validar(comImagem('De fora')), IMAGEM_REPETIDA);
});

test('T14 comp. 8: mesmo tipo e mesma entrada dos 2 ultimos projetos do perfil avisa', () => {
  criarVideo(comAbertura('Um', 'circulo'), 1);
  criarVideo(comAbertura('Dois', 'circulo'), 2);

  assert.match(validar(comAbertura('Tres', 'circulo')), ABERTURA_REPETIDA);
  assert.match(criarVideo(comAbertura('Quatro', 'circulo'), 3).saida, ABERTURA_REPETIDA);
});

test('T14 comp. 8: com um so projeto anterior a abertura igual nao avisa', () => {
  criarVideo(comAbertura('Um', 'circulo'), 1);

  assert.doesNotMatch(validar(comAbertura('Dois', 'circulo')), ABERTURA_REPETIDA);
  assert.doesNotMatch(criarVideo(comAbertura('Tres', 'circulo'), 2).saida, ABERTURA_REPETIDA);
});

test('T14 comp. 8: entrada ou tipo diferente em um dos 2 ultimos nao avisa', async (t) => {
  const casos: [string, Video][] = [
    ['outra entrada', comAbertura('Diferente', 'sobe')],
    ['outro tipo', { titulo: 'Diferente', cenas: [cenaComImagem('a', nova, 'circulo')] }],
  ];
  for (const [nome, ultimo] of casos) {
    await t.test(nome, () => {
      apagarProjetos();
      criarVideo(comAbertura('Um', 'circulo'), 1);
      criarVideo(comAbertura('Dois', 'circulo'), 2);
      criarVideo(ultimo, 3);

      assert.doesNotMatch(validar(comAbertura('Novo', 'circulo')), ABERTURA_REPETIDA);
    });
  }
});

test('T14 comp. 8: projeto de outro perfil nao conta para a abertura', () => {
  criarVideo(comAbertura('Um', 'circulo'), 1);
  criarVideo(comAbertura('Dois', 'circulo'), 2);
  const outro: Video = { titulo: 'Outro perfil', cenas: ['== a doc_citacao | 2s | texto="Frase"'] };
  criarVideo(outro, 3, 'documentario_escuro');

  assert.match(validar(comAbertura('Novo', 'circulo')), ABERTURA_REPETIDA);
});
