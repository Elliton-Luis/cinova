// T12 comp. 2, 3, 5, 6 e 7: aviso de cópia, termo e significado, limites, legenda padrão e hash.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { hashSegmentoCena } from '../engine/render/hash_segmento.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';

const perfil = () => carregarPerfil('ensaio_escuro');
const validar = (cenas: string) => validarRoteiroContraPerfil(
  interpretarRoteiro(`titulo: Síntese\nperfil: ensaio_escuro\n${cenas}\n`), perfil(), 'externo',
);
/** Os avisos que dizem a cena e o texto copiado. */
const avisosDeCopia = (cenas: string, texto: string, cena = 'a') =>
  validar(cenas).avisos.filter((a) => a.includes(`"${cena}"`) && a.includes(texto));
const cena = (params: string, fala: string, tipo = 'ensaio_imagem_texto', id = 'a') =>
  `== ${id} ${tipo} | 5s | ${params}\nnarrador: ${fala}`;

const FALA = 'Mesmo que eu nunca tenha certeza, eu vou pensar sobre isso.';

test('T12 comp. 7: cinco palavras na sequencia da fala avisam, quatro nao', async (t) => {
  await t.test('cinco', () => {
    const r = validar(cena('titulo="que eu nunca tenha certeza"', FALA));
    assert.equal(r.valido, true, 'é aviso, não erro');
    assert.equal(avisosDeCopia(cena('titulo="que eu nunca tenha certeza"', FALA), 'que eu nunca tenha certeza').length, 1);
  });
  await t.test('quatro', () => {
    assert.deepEqual(avisosDeCopia(cena('titulo="eu nunca tenha certeza"', FALA), 'eu nunca tenha certeza'), []);
  });
});

test('T12 comp. 7: a comparacao ignora maiuscula, acento e pontuacao', () => {
  const texto = 'PRECISO OBSERVACAO, RAZAO! DUVIDA... METODO';
  const fala = 'É preciso: observação, razão, dúvida, método.';

  assert.equal(avisosDeCopia(cena(`titulo="${texto}"`, fala), texto).length, 1);
});

// Palavras todas de conteúdo, ditas na ordem da lista; o título as mostra ao contrário, sem sequência.
const PALAVRAS = [
  'filosofia', 'ciencia', 'religiao', 'verdade', 'memoria', 'coragem', 'justica', 'liberdade', 'beleza', 'virtude',
  'prudencia', 'silencio', 'linguagem', 'natureza', 'historia',
];
const FORA = ['astronomia', 'geometria', 'retorica', 'musica'];
const misturado = (ditas: number, fora: number) =>
  [...PALAVRAS.slice(0, ditas).reverse(), ...FORA.slice(0, fora)].join(' ');

test('T12 comp. 7: 80 % das palavras de conteudo na fala, com 5 ou mais, avisa', async (t) => {
  const casos: [string, number, number, number][] = [
    ['4 de 4 (menos de 5 palavras)', 4, 0, 0], ['5 de 5', 5, 0, 1], ['12 de 15 (80 %)', 12, 3, 1],
    ['11 de 14 (79 %)', 11, 3, 0], ['8 de 11 (73 %)', 8, 3, 0],
  ];
  for (const [nome, ditas, fora, avisos] of casos) {
    await t.test(nome, () => {
      const texto = misturado(ditas, fora);
      const r = avisosDeCopia(cena(`titulo="${texto}"`, PALAVRAS.join(', ')), texto);
      assert.equal(r.length, avisos, r.join(' | '));
    });
  }
});

const COPIADA = 'eu vou pensar sobre isso';
// [cena, parâmetro de síntese]
const SINTESES: [string, string][] = [
  ['ensaio_imagem_texto', 'titulo'], ['ensaio_imagem_texto', 'texto'], ['ensaio_imagem', 'titulo'],
  ['ensaio_imagem', 'texto'], ['ensaio_frase', 'texto'], ['ensaio_definicao', 'texto'],
];

test('T12 comp. 7: o aviso vale para titulo, apoio e frase, e citacao=true o desliga', async (t) => {
  for (const [tipo, param] of SINTESES) {
    await t.test(`${tipo}: ${param}`, () => {
      const com = (extra: string) => avisosDeCopia(cena(`${param}="${COPIADA}" ${extra}`, FALA, tipo), COPIADA).length;
      assert.deepEqual([com(''), com('citacao=true')], [1, 0]);
    });
  }
});

test('T12 comp. 7: citacao vale so para a cena dela, e a fala de outra cena nao conta', () => {
  const duas = [
    cena(`titulo="${COPIADA}" citacao=true`, FALA), cena(`titulo="${COPIADA}"`, FALA, 'ensaio_imagem_texto', 'b'),
  ].join('\n');
  const outra = [
    cena(`titulo="${COPIADA}"`, 'Nada a ver.'), cena('titulo="Outro"', FALA, 'ensaio_imagem_texto', 'b'),
  ].join('\n');

  assert.deepEqual([avisosDeCopia(duas, COPIADA, 'a').length, avisosDeCopia(duas, COPIADA, 'b').length], [0, 1]);
  assert.deepEqual([...avisosDeCopia(outra, COPIADA, 'a'), ...avisosDeCopia(outra, COPIADA, 'b')], []);
});

test('T12 comp. 7: sem fala nao ha aviso de copia', () => {
  assert.deepEqual(avisosDeCopia(`== a ensaio_imagem_texto | 5s | titulo="${COPIADA}"`, COPIADA), []);
});

test('T12 comp. 6: so o termo ou so o significado avisa; os dois, ou nenhum, nao', async (t) => {
  const avisos = (tipo: string, params: string) => validar(`== a ${tipo} | 5s | texto="Uma ideia" ${params}`)
    .avisos.filter((a) => a.includes('"a"') && /termo|significado/.test(a)).length;
  for (const tipo of ['ensaio_imagem_texto', 'ensaio_imagem', 'ensaio_frase']) {
    await t.test(tipo, () => {
      assert.deepEqual(
        [avisos(tipo, 'termo="physis"'), avisos(tipo, 'significado="natureza"'),
          avisos(tipo, 'termo="physis" significado="natureza"'), avisos(tipo, '')],
        [1, 1, 0, 0],
      );
    });
  }
});

test('T12 comp. 5 e 6: os limites de termo, origem e significado', async (t) => {
  const casos: [string, number][] = [['termo', 24], ['origem', 20], ['significado', 90]];
  for (const [nome, limite] of casos) {
    await t.test(nome, () => {
      // Termo e significado vão sempre juntos, para o aviso de par incompleto não entrar na conta.
      const com = (n: number) => {
        const params = { termo: 'physis', significado: 'natureza', [nome]: 'a'.repeat(n) };
        const linha = Object.entries(params).map(([k, v]) => `${k}="${v}"`).join(' ');
        return validar(`== a ensaio_definicao | 5s | ${linha}`).avisos.filter((a) => a.includes(`"${nome}"`)).length;
      };
      assert.deepEqual([com(limite), com(limite + 1)], [0, 1]);
    });
  }
});

test('T12 comp. 5: ensaio_definicao e do perfil e o catalogo apresenta os parametros dela', () => {
  assert.ok(perfil().cenas_permitidas.includes('ensaio_definicao'));
  const texto = (METADADOS_CENAS.ensaio_definicao?.parametros ?? []).join('\n');
  const nomes = ['imagem', 'busca_imagem', 'credito', 'chapeu', 'termo', 'origem', 'significado', 'texto'];

  assert.deepEqual(nomes.filter((n) => !texto.includes(n)), []);
});

test('T12 comp. 3: o roteiro do ensaio sai com legenda sem pedir', () => {
  assert.equal(interpretarRoteiro('titulo: L\nperfil: ensaio_escuro\n== a ensaio_frase | 3s\n').legendas, true);
});

function linhaDoTempo(cabecalho: string, segundosDaUltima: number) {
  const roteiro = interpretarRoteiro(
    `titulo: Hash\nperfil: ensaio_escuro\n${cabecalho}\n== a ensaio_frase | 3s | texto="Um"\n`
    + `== b ensaio_imagem_texto | 3s | titulo="Dois"\n== c ensaio_definicao | ${segundosDaUltima}s | termo="tres"\n`,
  );
  return montarTimelineProjeto(roteiro, perfil(), { modo: 'sem_voz' }, (s) => s);
}
const hashes = (tl: ReturnType<typeof linhaDoTempo>) =>
  tl.cenas.slice(0, 2).map((c) => hashSegmentoCena(tl, c, 1, 'base', PASTA_DADOS_TESTE));

test('T12 comp. 2: mudar a duracao do video ou o nome do canal nao refaz as outras cenas', async (t) => {
  const base = hashes(linhaDoTempo('canal: Crivo Racional', 3));
  await t.test('duracao', () => assert.deepEqual(hashes(linhaDoTempo('canal: Crivo Racional', 30)), base));
  await t.test('nome do canal', () => assert.deepEqual(hashes(linhaDoTempo('canal: Outro Nome', 3)), base));
  await t.test('sem canal', () => assert.deepEqual(hashes(linhaDoTempo('', 3)), base));
});

test('T12 comp. 2: mudar uma cena nao refaz os segmentos das outras', () => {
  const tl = linhaDoTempo('canal: Crivo Racional', 3);
  const outra = structuredClone(tl);
  outra.cenas[2].params.termo = 'quatro';

  assert.deepEqual(hashes(outra), hashes(tl));
  assert.notEqual(hashSegmentoCena(outra, outra.cenas[2], 1, 'base', PASTA_DADOS_TESTE),
    hashSegmentoCena(tl, tl.cenas[2], 1, 'base', PASTA_DADOS_TESTE));
});

test('T12 "Nunca": a engine nao cita o perfil nem as cenas dele', () => {
  const citam = readdirSync(DIR_ENGINE, { recursive: true, encoding: 'utf-8' })
    .filter((f) => /\.(ts|tsx)$/.test(f))
    .filter((f) => /ensaio/i.test(readFileSync(path.join(DIR_ENGINE, f), 'utf-8')));

  assert.deepEqual(citam, []);
});
