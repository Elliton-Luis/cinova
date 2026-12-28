// T12 comp. 20 e 21: um bloco por frase ou vírgula, e a fala limpa do roteiro com o tempo do áudio.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';
import { type CenaFalada, dialogosDaLegenda, assDe, lerSrt, produzirFinal } from './legendas_de_projeto.ts';

const FRASES = [
  'Isso é raro.', 'Pense.',
  'Quando alguém aceita uma ideia sem nunca duvidar dela, o nome disso é apenas fé.',
  'Ninguém nasce sabendo julgar todas as coisas que escuta no meio da rua.',
  'E daí?', 'Vale a pena perguntar de novo, mesmo tarde.',
  'Mesmo que eu nunca tenha certeza de nada nesta vida inteira, eu vou continuar pensando sobre isso com calma.',
  'A filosofia começa assim.',
];
// Duas ou três frases por cena, para o bloco ter a chance de juntar o fim de uma com o começo da outra.
const falas = [[0, 1, 2], [3, 4], [5, 6], [7, 0]].map((ids) => ids.map((i) => FRASES[i]).join(' '));
// O áudio gagueja depois da quarta palavra: 1,6 s a mais, que a legenda limpa não mostra.
const GAGUEIRA = 'Quero falar sobre a racionalização. Depois disso vem o resto.';
const INICIOS = [0.2, 0.4, 0.6, 0.8, 1, 3, 3.2, 3.4, 3.6, 3.7];
const CENAS: CenaFalada[] = [...falas.map((fala) => ({ fala })), { fala: GAGUEIRA, inicios: INICIOS }];

let projeto: ManifestoProjeto;
let blocos: ReturnType<typeof lerSrt>['blocos'];
let textos: string[];
before(async () => {
  projeto = await produzirFinal('Frases', CENAS);
  blocos = lerSrt(projeto).blocos;
  textos = blocos.map((b) => b.linhas.join(' ').replace(/\s+/g, ' ').trim());
});

const FIM_DE_FRASE = /[.!?…]["”]?$/;

test('T12 comp. 20: um bloco nunca junta o fim de uma frase com o comeco de outra', () => {
  const juntos = textos.filter((t) => t.split(' ').slice(0, -1).some((p) => FIM_DE_FRASE.test(p)));

  assert.deepEqual(juntos, []);
});

test('T12 comp. 20: nenhum bloco tem uma palavra so, salvo a frase de uma palavra', () => {
  const sozinhas = textos.filter((t) => t.split(' ').length === 1 && t !== 'Pense.');

  assert.deepEqual(sozinhas, []);
});

test('T12 comp. 20: a frase que cabe num bloco fica inteira', () => {
  for (const frase of ['Isso é raro.', 'Pense.', 'E daí?', 'A filosofia começa assim.']) {
    assert.ok(textos.includes(frase), `"${frase}" partida ou junta: ${textos.join(' | ')}`);
  }
});

test('T12 comp. 20: a frase longa quebra na virgula quando cada parte cabe', () => {
  for (const parte of ['inteira,']) {
    assert.ok(textos.some((t) => t.endsWith(parte)), `nenhum bloco termina em "${parte}": ${textos.join(' | ')}`);
  }
});

test('T12 comp. 20: a legenda gravada segue os blocos e tem no maximo 2 linhas', () => {
  for (const b of blocos) assert.ok(b.linhas.length <= 2, b.linhas.join(' / '));
  for (const d of dialogosDaLegenda(assDe(projeto))) {
    assert.ok((d.linha.match(/\\N/g)?.length ?? 0) <= 1, d.linha);
  }
});

test('T12 comp. 21: a legenda usa a fala do roteiro, palavra por palavra, com as maiusculas dela', () => {
  assert.equal(textos.join(' '), CENAS.map((c) => c.fala).join(' '));
});

test('T12 comp. 21: as palavras depois da gagueira guardam o tempo do audio', () => {
  const comeco = (CENAS.length - 1) * 4;
  const depois = blocos.find((b) => b.linhas.join(' ').startsWith('Depois'));
  const antes = blocos.filter((b) => b.inicio >= comeco - 0.05 && b.inicio < comeco + 2.9);

  assert.ok(depois, `a segunda frase não abre um bloco: ${textos.join(' | ')}`);
  assert.ok(Math.abs(depois.inicio - (comeco + 3)) <= 0.15, `"Depois" em ${depois.inicio - comeco} s; o áudio diz em 3 s`);
  assert.ok(antes.length > 0 && antes.every((b) => b.fim <= comeco + 3.05));
});
