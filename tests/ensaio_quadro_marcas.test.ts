// T11 comp. 5: o risco sobre as palavras, a resposta e a frase com imagem.
import {
  caixa, desenharPontos, ehMarfim, ehVerde, ehVermelho, fracao, prepararQuadros, type Quadro,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

const FRASE = 'ensaio_frase | 8s | texto="Uma fonte da verdade" risco="fonte da verdade"';
const DITA: [string, number][] = [['uma', 0], ['fonte', 20], ['da', 30], ['verdade', 60]];
const vermelhos = (q: Quadro) => q.pontos.filter(ehVermelho);

test('T11 comp. 5: o risco so comeca quando a fala diz a ultima palavra, e e continuo', async () => {
  assert.equal(vermelhos(await desenharPontos(FRASE, 55, DITA)).length, 0, 'risco antes da última palavra');
  const fim = await desenharPontos(FRASE, 120, DITA);
  const risco = vermelhos(fim);
  const { esquerda, direita } = caixa(risco);

  const colunas = new Set(risco.map((p) => p.x));
  const falhas = Array.from({ length: direita - esquerda + 1 }, (_, i) => esquerda + i).filter((x) => !colunas.has(x));
  assert.deepEqual(falhas, [], 'o risco tem falhas');
  // Cruza as palavras de "risco", e não a primeira.
  assert.ok(esquerda > caixa(fim.pontos.filter((p) => ehMarfim(p) && p.y < fim.altura)).esquerda + 10);
  assert.ok(direita - esquerda > 0.15 * fim.largura, `risco curto: ${direita - esquerda}`);
});

test('T11 comp. 5: o risco cresce da esquerda para a direita', async () => {
  const meio = caixa(vermelhos(await desenharPontos(FRASE, 64, DITA)));
  const fim = caixa(vermelhos(await desenharPontos(FRASE, 120, DITA)));

  assert.ok(Math.abs(meio.esquerda - fim.esquerda) <= 4, `${meio.esquerda} e ${fim.esquerda}`);
  assert.ok(meio.direita < fim.direita - 8, `${meio.direita} e ${fim.direita}`);
});

test('T11 comp. 5: quando_risco muda o momento', async () => {
  const q = await desenharPontos(`${FRASE} quando_risco="agora"`, 45, [['agora', 5], ...DITA.slice(1, 3), ['verdade', 150]]);

  assert.ok(vermelhos(q).length > 20, 'o risco não entrou em quando_risco');
});

test('T11: resposta aparece em vermelho', async () => {
  const q = await desenharPontos('ensaio_frase | 8s | texto="É fé?" resposta="Não."', 180, [['fé', 0], ['não', 60]]);

  assert.ok(vermelhos(q).length > 20, 'sem resposta em vermelho');
});

// T12 comp. 10: na tela cheia, só a região do texto escurece.
test('T12: a frase com imagem cobre a tela e escurece so atras do texto', async () => {
  const q = await desenharPontos('ensaio_frase | 8s | texto="Fé" imagem="verde_largo.png" tom="original"', 100);
  const g = (x: number, y: number) => q.pontos[y * q.largura + x].g;

  assert.ok(fracao(q, ehVerde) > 0.9, `imagem em ${fracao(q, ehVerde)} da tela`);
  // Comp. 18: a obra inteira escurece de leve; atrás do texto, mais.
  const canto = Math.max(g(20, 20), g(460, 20), g(20, 250), g(460, 250));
  assert.ok(canto > 110, `obra escurecida demais: ${canto}`);
  assert.ok(g(160, 135) < 120 && g(160, 135) < canto - 20, `atrás do texto: ${g(160, 135)}; canto: ${canto}`);
});
