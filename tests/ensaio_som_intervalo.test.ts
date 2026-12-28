// T24 comp. 12: pelo menos 2 s entre sons automáticos, e a prioridade no conflito.
import { FPS, ensaio, nomes, sonsDe, type Cena } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const termo = (segundo: number, segundos = 10): Cena => ({
  tipo: 'ensaio_imagem_texto', segundos, params: 'termo="Fé" significado="confiar" quando_termo="um"', falas: [['um', segundo]],
});
const carimbo = (segundo: number, segundos = 10): Cena => ({
  tipo: 'ensaio_imagem_texto', segundos, params: 'carimbo="PROVA" quando_carimbo="dois"', falas: [['dois', segundo]],
});
const termoECarimbo = (segundoDoCarimbo: number): Cena => ({
  tipo: 'ensaio_imagem_texto',
  params: 'termo="Fé" significado="confiar" carimbo="PROVA" quando_termo="um" quando_carimbo="dois"',
  falas: [['um', 1], ['dois', segundoDoCarimbo]],
});
const circulo = (segundos = 1.5): Cena => ({ segundos, params: 'texto="Ideia" entrada=circulo' });
const sino = (segundos = 1.5): Cena => ({ tipo: 'ensaio_encerramento', segundos, params: 'titulo="Canal"' });
const risco = (segundo: number, segundos = 4): Cena => ({
  segundos, params: 'texto="nova" risco="nova"', falas: [['nova', segundo]],
});

test('T24 comp. 12: com 2 s exatos tocam os dois, e com um quadro a menos so o de maior prioridade', () => {
  // T31 comp. 10: na primeira cena o texto entraria no começo; com uma cena antes, ele segue a fala.
  const antes: Cena = { segundos: 3 };

  assert.deepEqual(sonsDe([antes, termoECarimbo(3)]), [['caneta_papel', 96], ['carimbo_borracha', 144]]);
  assert.deepEqual(sonsDe([antes, termoECarimbo(71 / 24)]), [['carimbo_borracha', 143]]);
});

test('T24 comp. 12: a ordem resposta, carimbo, risco, encerramento, circulo e os outros vale entre cenas vizinhas', async (t) => {
  const resposta: Cena = { segundos: 4, params: 'texto="Sim" resposta="Não."', falas: [['Sim', 0.1], ['Não.', 0.5]] };
  const casos: [string, Cena[], string][] = [
    ['circulo vence termo', [termo(0.5, 1.5), circulo(4)], 'whoosh_grave'],
    ['encerramento vence circulo', [circulo(), sino(4)], 'sino'],
    ['risco vence encerramento', [sino(), risco(0.25)], 'caneta_papel'],
    ['carimbo vence risco', [risco(0.5, 1.5), carimbo(0.25, 4)], 'carimbo_borracha'],
    ['resposta vence carimbo', [carimbo(0, 1.25), resposta], 'impacto'], // T31 comp. 7: cena curta adianta o texto
  ];
  for (const [nome, cenas, vence] of casos) {
    await t.test(nome, () => assert.deepEqual(nomes(sonsDe(cenas)), [vence]));
  }
});

test('T24 comp. 12: com prioridade igual fica o que toca antes', () => {
  const imagemETermo: Cena = {
    tipo: 'ensaio_imagem_texto', params: 'imagem="originais/a.jpg" termo="Fé" significado="confiar" quando_termo="um"', falas: [['um', 1]],
  };

  assert.deepEqual(nomes(sonsDe([imagemETermo])), ['papel_pousando']);
});

test('T24 comp. 12: um som descartado nao bloqueia o seguinte', () => {
  // Quadros 0 (círculo), 42 (termo, a menos de 2 s) e 80 (termo, a mais de 2 s do círculo).
  assert.deepEqual(sonsDe([circulo(), termo(0.25, 1.5), termo(1 / 3, 4)]), [['whoosh_grave', 0], ['caneta_papel', 80]]);
});

test('T24 comp. 12: o intervalo vem de intervalo_min_s do bloco mixagem', () => {
  const perfil = structuredClone(ensaio()) as ReturnType<typeof ensaio> & { mixagem?: Record<string, number> };
  assert.equal(perfil.mixagem?.intervalo_min_s, 2);
  perfil.mixagem.intervalo_min_s = 4;

  assert.deepEqual(nomes(sonsDe([termoECarimbo(3)], perfil)), ['carimbo_borracha']);
});

test('T24 comp. 12: automatico a menos de 2 s de um som do roteiro nao toca, antes ou depois', async (t) => {
  const comSom = (som: string): Cena => ({ segundos: 2, sons: [som] });
  const casos: [string, Cena[], [string, number][]][] = [
    ['depois do ~', [comSom('apito 1.5'), termo(0.25)], [['apito', 36]]],
    ['antes do ~', [circulo(), comSom('apito 0')], [['apito', 36]]], // T31 comp. 7: o texto já não entra a menos de 2 s do corte
    ['2 s exatos', [comSom('apito 0'), termo(0, 4)], [['apito', 0], ['caneta_papel', 2 * FPS]]],
    ['ganha do de maior prioridade', [comSom('apito 1.5'), carimbo(0.25)], [['apito', 36]]],
  ];
  for (const [nome, cenas, esperado] of casos) {
    await t.test(nome, () => assert.deepEqual(sonsDe(cenas), esperado));
  }
});

test('T24 comp. 12: sons do roteiro nao sao cortados pelo intervalo', () => {
  assert.deepEqual(sonsDe([{ sons: ['apito 1', 'apito 1.5'] }]), [['apito', 24], ['apito', 36]]);
});
