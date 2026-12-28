// T24 comp. 9, 10 e 11: os sons automáticos e o instante deles.
import { FPS, ensaio, nomes, sonsDe, type Cena } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { METADADOS_CENAS } from '../perfis/catalogo_cenas.ts';
import type { RegraFoleyCena } from '../engine/contratos.ts';

const IMAGEM = 'imagem="originais/a.jpg"';
const RISCO: Cena = {
  params: 'texto="Não é uma verdade nova." risco="verdade nova"',
  falas: [['Não', 1], ['é', 1.5], ['uma', 2], ['verdade', 2.5], ['nova.', 3]],
};
const PERGUNTA: [string, number][] = [['Pensar', 1], ['só', 1.5], ['com', 2], ['certeza?', 2.5]];
// T31 comp. 2: as mesmas palavras sem espera maior que 1 s na tela, para a frase continuar a seguir a fala.
const SEM_ESPERA: [string, number][] = [['Pensar', 0.25], ['só', 1], ['com', 1.75], ['certeza?', 2.5]];
const tocam = (som: string, c: Cena) => sonsDe([c]).filter(([n]) => n === som).map(([, q]) => q);

test('T24 comp. 9 e 10: o som toca no instante em que o elemento aparece', async (t) => {
  const casos: [string, Cena, string, number][] = [
    ['risco', RISCO, 'caneta_papel', 3 * FPS],
    ['carimbo', { tipo: 'ensaio_comparacao', params: 'esq_titulo="A" dir_titulo="B" carimbo="NÃO É PROVA" quando_carimbo="prova"', falas: [['prova', 4]] }, 'carimbo_borracha', 4 * FPS],
    ['termo', { tipo: 'ensaio_definicao', params: `${IMAGEM} termo="Filosofar" significado="Refletir" quando_termo="filosofar"`, falas: [['filosofar', 3]] }, 'caneta_papel', 3 * FPS],
    ['resposta dita', { params: 'texto="Pensar só com certeza?" resposta="Não."', falas: [...PERGUNTA, ['Não.', 4]] }, 'impacto', 4 * FPS],
    ['resposta nao dita', { params: 'texto="Pensar só com certeza?" resposta="Não."', falas: SEM_ESPERA }, 'impacto', 60 + 19],
    ['segunda imagem do dueto', { tipo: 'ensaio_dueto', params: 'esq_imagem="originais/a.jpg" dir_imagem="originais/b.jpg" esq_texto="Reza" dir_texto="Repete" quando_dir_texto="repete"', falas: [['repete', 5]] }, 'whoosh', 5 * FPS],
  ];
  for (const [nome, c, som, quadro] of casos) {
    await t.test(nome, () => assert.deepEqual(tocam(som, c), [quadro]));
  }
});

test('T24 comp. 10: entrada, imagem emoldurada e encerramento tocam no comeco da cena', async (t) => {
  const casos: [string, Cena, string][] = [
    ['entrada circulo', { params: 'texto="Ideia" entrada=circulo' }, 'whoosh_grave'],
    ['entrada direita', { params: 'texto="Ideia" entrada=direita' }, 'papel_deslizando'],
    ['imagem e texto', { tipo: 'ensaio_imagem_texto', params: `${IMAGEM} titulo="Ler"` }, 'papel_pousando'],
    ['imagem inteira', { tipo: 'ensaio_imagem', params: IMAGEM }, 'papel_pousando'],
    ['definicao com imagem', { tipo: 'ensaio_definicao', params: `${IMAGEM} chapeu="DEFINIÇÃO"` }, 'papel_pousando'],
    ['encerramento', { tipo: 'ensaio_encerramento', params: 'titulo="Canal"' }, 'sino'],
  ];
  for (const [nome, c, som] of casos) {
    await t.test(nome, () => {
      const sons = sonsDe([{ segundos: 5 }, c]);

      assert.deepEqual(nomes(sons), [som]);
      assert.ok(sons[0][1] >= 5 * FPS && sons[0][1] <= 5 * FPS + 7, `quadro ${sons[0][1]}`);
    });
  }
});

test('T24 comp. 9 e 10: sem o parametro, ou com outro valor, nao ha som', async (t) => {
  const casos: [string, Cena][] = [
    ['frase simples', {}],
    ['frase com risco vazio', { params: 'texto="Ideia" risco=""' }],
    ['entrada corte', { params: 'texto="Ideia" entrada=corte' }],
    ['entrada sobe', { params: 'texto="Ideia" entrada=sobe' }],
    ['ensaio_imagem sem imagem e sem entrada', { tipo: 'ensaio_imagem', params: 'faixa="Tempo"' }],
    ['imagem cheia nao tem moldura', { tipo: 'ensaio_imagem', params: `${IMAGEM} modo=cheia` }],
    ['frase com imagem de fundo', { params: `texto="Ideia" ${IMAGEM}` }],
    ['imagens do dueto nao tem moldura', { tipo: 'ensaio_dueto', params: `${IMAGEM.replace('imagem', 'esq_imagem')} esq_texto="Reza"` }],
    ['comparacao sem carimbo', { tipo: 'ensaio_comparacao', params: 'esq_titulo="A" dir_titulo="B"' }],
  ];
  for (const [nome, c] of casos) {
    await t.test(nome, () => assert.deepEqual(sonsDe([c]), []));
  }
});

const comRegra = (regra: Record<string, unknown>) => ({
  ...ensaio(), id: 'outro_nome',
  foley_padrao: { ensaio_frase: [{ som: 'apito', volume: 0.1, ...regra } as unknown as RegraFoleyCena] },
});

test('T24 comp. 9: com e valor valem para qualquer regra do perfil, sem nome de perfil na engine', () => {
  const porRisco = comRegra({ com: 'risco', prioridade: 1 });
  const porValor = comRegra({ com: 'entrada', valor: 'circulo', prioridade: 1 });

  assert.deepEqual(sonsDe([RISCO], porRisco), [['apito', 3 * FPS]]);
  assert.deepEqual(sonsDe([{}], porRisco), []);
  assert.deepEqual(sonsDe([{ params: 'texto="Ideia" entrada=direita' }], porValor), []);
  assert.deepEqual(nomes(sonsDe([{ params: 'texto="Ideia" entrada=circulo' }], porValor)), ['apito']);
});

test('T24 comp. 9: regra sem com funciona como hoje', () => {
  assert.deepEqual(sonsDe([{}], comRegra({ em_s: 1 })), [['apito', FPS]]);
});

test('T24 comp. 9 (Decisoes): o catalogo devolve o quadro do elemento e omite o parametro ausente', () => {
  const calcular = (METADADOS_CENAS.ensaio_frase as unknown as {
    instantes_dos_elementos?: (p: object, w: object[], t: object) => Record<string, number>;
  }).instantes_dos_elementos;
  assert.equal(typeof calcular, 'function');
  const palavras = ['verdade', 'nova'].map((texto, i) => ({ texto, inicio: 48 + 24 * i, fim: 60 + 24 * i }));

  const r = calcular!({ texto: 'verdade nova', risco: 'nova' }, palavras, { duracao: 240, fps: FPS });

  assert.equal(r.risco, 72);
  assert.deepEqual(['resposta', 'carimbo', 'termo'].filter((k) => k in r), []);
});

test('T24 comp. 11: cena com ~ usa so os sons do roteiro', () => {
  assert.deepEqual(sonsDe([{ ...RISCO, sons: ['apito 8'] }]), [['apito', 8 * FPS]]);
});

test('T24 comp. 11: sons=nenhum desliga os automaticos so daquela cena', () => {
  const desligada: Cena = { ...RISCO, params: `${RISCO.params} sons=nenhum` };

  assert.deepEqual(sonsDe([desligada]), []);
  assert.deepEqual(sonsDe([desligada, RISCO]), [['caneta_papel', 13 * FPS]]);
});

test('T24 comp. 11: sons=nenhum nao desliga o ~ do roteiro', () => {
  assert.deepEqual(sonsDe([{ ...RISCO, params: `${RISCO.params} sons=nenhum`, sons: ['apito 1'] }]), [['apito', FPS]]);
});
