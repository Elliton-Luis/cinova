// T12 comp. 7: com citacao=true a legenda não repete o texto grande, e o .srt continua completo.
import assert from 'node:assert/strict';
import { before, test } from 'node:test';
import type { ManifestoProjeto } from '../engine/contratos.ts';
import { type CenaFalada, lerSrt, limpar, palavrasGravadas, produzirFinal } from './legendas_de_projeto.ts';

const palavras = (s: string) => limpar(s).split(' ');
const FRASE = 'Mesmo que eu nunca tenha certeza, eu vou pensar sobre isso.';
const [ANTES, CITADA, DEPOIS] = ['Parece estranho demais.', 'Quero viver perguntando sempre.', 'Agora voltamos ao assunto comum.'];
const PARCIAL = 'A dúvida é um método antigo e paciente de quem procura.';

const CENAS: CenaFalada[] = [
  // c0: a fala inteira está no texto grande.
  { fala: FRASE, params: `texto="${FRASE}" citacao=true` },
  // c1: uma frase do meio está no texto grande (aqui no título, sem acento nem pontuação).
  { fala: `${ANTES} ${CITADA} ${DEPOIS}`, tipo: 'ensaio_imagem_texto', params: 'titulo="quero viver perguntando sempre" citacao=true' },
  // c2: o texto grande tem só um pedaço da frase.
  { fala: PARCIAL, params: 'texto="um método antigo" citacao=true' },
  // c3: citação que a fala não diz com essas palavras.
  { fala: 'Sócrates perguntava na praça.', params: 'texto="Perguntar é começar" citacao=true' },
  // c4: cópia sem citacao.
  { fala: 'Toda certeza apressada envelhece mal.', params: 'texto="Toda certeza apressada envelhece mal."' },
];

let projeto: ManifestoProjeto;
before(async () => { projeto = await produzirFinal('Citação', CENAS); });
/** As palavras gravadas enquanto a fala da cena `i` toca (cada cena tem 4 s). */
const gravadas = (i: number) => palavrasGravadas(projeto, i * 4, (i + 1) * 4);
const faltam = (i: number, texto: string) => palavras(texto).filter((p) => !gravadas(i).includes(p));

test('T12 comp. 7: o trecho inteiro no texto grande sai da legenda gravada', () => {
  assert.deepEqual(gravadas(0), []);
});

test('T12 comp. 7: a legenda some so no trecho citado e volta no resto da fala', () => {
  assert.deepEqual(palavras(CITADA).filter((p) => gravadas(1).includes(p)), [], 'a legenda repete o texto grande');
  assert.deepEqual([...faltam(1, ANTES), ...faltam(1, DEPOIS)], []);
});

test('T12 comp. 7: com o trecho so em parte no texto grande, o resto da frase continua', () => {
  const grande = palavras('um método antigo');

  assert.deepEqual(faltam(2, PARCIAL).filter((p) => !grande.includes(p)), []);
});

test('T12 comp. 7: citacao=true sem a fala no texto grande nao corta a legenda', () => {
  assert.deepEqual(faltam(3, CENAS[3].fala), []);
});

test('T12 comp. 7: sem citacao a legenda nao muda', () => {
  assert.deepEqual(faltam(4, CENAS[4].fala), []);
});

test('T12 comp. 7 e 15: o .srt continua completo', () => {
  const srt = lerSrt(projeto).blocos.map((b) => b.linhas.join(' ')).join(' ');

  assert.equal(limpar(srt), limpar(CENAS.map((c) => c.fala).join(' ')));
});

test('T12 "Nunca": a legenda de outro perfil nao some com citacao=true', async () => {
  const outro = await produzirFinal(
    'Outro perfil', [{ fala: FRASE, tipo: 'doc_citacao', params: `texto="${FRASE}" citacao=true` }], true, 'documentario_escuro',
  );

  assert.deepEqual(palavras(FRASE).filter((p) => !palavrasGravadas(outro).includes(p)), []);
});
