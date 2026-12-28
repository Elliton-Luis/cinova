// T31 comp. 6 e 13: os avisos de ritmo do validar e a coluna "vazio no começo" do plano.
import './ambiente_isolado.ts';
import { cli, gravarRoteiro } from './plano_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

let contador = 0;

/** As linhas de aviso do `validar` que citam a cena. Os avisos do roteiro inteiro ficam de fora. */
async function avisosDaCena(segundos: number, params: string): Promise<string[]> {
  const roteiro = gravarRoteiro(`ritmo${++contador}`, [`== zeta_um ensaio_frase | ${segundos}s | ${params}`]);
  const saida = await cli(['roteiro', 'validar', roteiro, '--perfil=ensaio_escuro']);
  return saida.split(/\r?\n/).filter((l) => l.includes('zeta_um'));
}

const TEMPO = /\d+([.,]\d+)?\s?s\b/;

test('T31 comp. 6: mais de 4 s sem nada novo na tela avisa com a cena e o tempo', async () => {
  const avisos = await avisosDaCena(12, 'texto="Ideia"');

  assert.ok(avisos.some((a) => TEMPO.test(a)), avisos.join('\n') || 'sem aviso');
});

test('T31 comp. 6: menos de 4 s sem nada novo nao avisa', async () => {
  assert.deepEqual(await avisosDaCena(4, 'texto="Ideia"'), []);
});

test('T31 comp. 6: texto grande sem tempo de leitura avisa com a cena e o tempo', async () => {
  const avisos = await avisosDaCena(2, 'texto="um dois tres quatro cinco seis sete oito nove dez"');

  assert.ok(avisos.some((a) => TEMPO.test(a)), avisos.join('\n') || 'sem aviso');
});

test('T31 comp. 6: quando_ aceito e ignorado pela cena avisa com o nome do parametro', async () => {
  const avisos = await avisosDaCena(4, 'texto="Ideia" quando_titulo="Ideia"');

  assert.ok(avisos.some((a) => a.includes('quando_titulo')), avisos.join('\n') || 'sem aviso');
});

test('T31 comp. 3 e 6: quando_texto em ensaio_frase funciona e nao gera aviso', async () => {
  assert.deepEqual(await avisosDaCena(4, 'texto="Ideia" quando_texto="Ideia"'), []);
});

test('T31 comp. 13: o plano mostra a coluna do vazio no comeco', async () => {
  const roteiro = gravarRoteiro('vazio', ['== abre_x ensaio_frase | 6s | texto="Juros altos"', 'Juros altos']);

  const saida = await cli(['plano', roteiro], { dubles: ['plano_sem_render_duble.ts'] });

  assert.match(saida, /vazio no come[çc]o/i);
});
