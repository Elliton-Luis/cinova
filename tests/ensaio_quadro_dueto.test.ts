// T11 comp. 1 e 2: o dueto. A imagem da esquerda é vermelha, a da direita é azul, sem tom sépia.
import {
  assertDiferentes, assertIguais, caixa, desenharPontos, ehAzul as azulComSombra, ehMarfim, falaCom, fracao,
  linhaDoTempo, prepararQuadros, quadro, type Ponto,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

prepararQuadros();

// Só a cor pura da imagem: a borda colorida das letras não conta.
const ehVermelho = (p: Ponto): boolean => p.r > 220 && p.g < 40 && p.b < 40;
const ehAzul = (p: Ponto): boolean => p.b > 220 && p.r < 40 && p.g < 40;

const DUETO = 'ensaio_dueto | 8s | esq_imagem="vermelho.png" dir_imagem="azul.png" tom="original"';
const TEXTOS = 'esq_texto="Prece" dir_texto="Bomba"';
const desenhar = (params: string, falas: [string, number][], frame: number) =>
  quadro(linhaDoTempo(`${DUETO} ${params}`, falas.length ? falaCom(...falas) : []), frame);
const pontos = (params: string, falas: [string, number][], frame: number, formato = '16:9') =>
  desenharPontos(`${DUETO} ${params}`, frame, falas, formato);

type Q = Awaited<ReturnType<typeof pontos>>;

function assertLadoALado(q: Q): void {
  const [vermelho, azul] = [q.pontos.filter(ehVermelho), q.pontos.filter(ehAzul)];
  assert.ok(fracao(q, ehVermelho) > 0.05 && fracao(q, ehAzul) > 0.05, 'faltam as duas imagens');
  assert.ok(fracao(q, ehAzul) < 0.45, 'a imagem da direita cresceu');
  assert.ok(caixa(vermelho).direita < caixa(azul).esquerda, 'não estão lado a lado');
}

// Na tela cheia o texto escurece a obra (T12 comp. 18): aqui o azul sombreado também é a obra.
function assertCheia(q: Q): void {
  assert.equal(fracao(q, ehVermelho), 0, 'a imagem da esquerda ainda aparece');
  assert.ok(fracao(q, azulComSombra) > 0.6, `azul em ${fracao(q, azulComSombra)} da tela`);
  const cantos = q.pontos.filter((p) => p.y === 0 && (p.x === 0 || p.x === q.largura - 1));
  assert.ok(cantos.every(azulComSombra), 'os cantos de cima não têm a imagem');
}

test('T11 comp. 1: a esquerda entra no comeco e a direita so com o dir_texto', async () => {
  const falas: [string, number][] = [['bomba', 100]];
  const antes = await pontos(TEXTOS, falas, 20);
  const depois = await pontos(TEXTOS, falas, 160);

  assert.ok(fracao(antes, ehVermelho) > 0.05, 'a esquerda não entrou no começo');
  assert.ok(fracao(antes, ehAzul) < 0.005, 'a direita entrou antes do dir_texto');
  assertLadoALado(depois);
});

test('T11 comp. 1: sem final_titulo e sem quando_cresce as duas ficam lado a lado ate o fim', async () => {
  assertLadoALado(await pontos(TEXTOS, [['prece', 0], ['bomba', 30]], 191));
});

test('T11 comp. 1: a direita cresce em 1,5 s quando a fala chega ao final_titulo', async () => {
  const params = `${TEXTOS} final_titulo="Aceita"`;
  const falas: [string, number][] = [['bomba', 20], ['aceita', 80]];

  assertLadoALado(await pontos(params, falas, 75));
  // No meio do 1,5 s (36 quadros): maior que antes e ainda não cheia.
  const meio = fracao(await pontos(params, falas, 98), ehAzul);
  assert.ok(meio > fracao(await pontos(params, falas, 75), ehAzul) + 0.05, `no meio: ${meio}`);
  assert.ok(fracao(await pontos(params, falas, 98), ehVermelho) > 0 || meio < 0.9, `no meio: ${meio}`);
  assertCheia(await pontos(params, falas, 122));
});

test('T11 comp. 1: quando_cresce muda o momento, com e sem final_titulo', async (t) => {
  const falas: [string, number][] = [['agora', 20], ['bomba', 30], ['aceita', 150]];
  for (const [nome, extra] of [['com final_titulo', 'final_titulo="Aceita"'], ['sem final_titulo', '']]) {
    await t.test(nome, async () => {
      assertCheia(await pontos(`${TEXTOS} ${extra} quando_cresce="agora"`, falas, 100));
    });
  }
});

test('T11 comp. 1: os textos dos lados somem quando a imagem cresce', async () => {
  const falas: [string, number][] = [['prece', 0], ['bomba', 20], ['aceita', 60]];
  const com = (esq: string, dir: string) => `esq_texto="${esq}" dir_texto="${dir}" final_titulo="Aceita"`;
  const um = com('Prece', 'Bomba');
  const outro = com('Prece de todo dia', 'Bomba que caiu');

  assertDiferentes(await desenhar(um, falas, 55), await desenhar(outro, falas, 55), 'textos antes de crescer');
  await assertIguais(await desenhar(um, falas, 150), await desenhar(outro, falas, 150), 'textos depois de crescer');
});

test('T11: final_titulo, final_texto e credito aparecem', async (t) => {
  const falas: [string, number][] = [['bomba', 20], ['aceita', 60], ['fim', 80]];
  const base = `${TEXTOS} quando_cresce="aceita"`;
  for (const extra of ['final_titulo="Aceita"', 'final_texto="fim de tudo"', 'credito="Museu, CC0"']) {
    await t.test(extra, async () => {
      assertDiferentes(await desenhar(base, falas, 160), await desenhar(`${base} ${extra}`, falas, 160));
    });
  }
});

test('T11 comp. 2: em 9:16 uma imagem fica sobre a outra, com o texto de cada uma abaixo', async () => {
  const q = await pontos('esq_texto="Prece" dir_texto="Bomba"', [['prece', 0], ['bomba', 30]], 191, '9:16');
  const [cima, baixo] = [caixa(q.pontos.filter(ehVermelho)), caixa(q.pontos.filter(ehAzul))];
  const textos = q.pontos.filter(ehMarfim);

  assert.ok(cima.base < baixo.topo, `vermelho até ${cima.base}, azul desde ${baixo.topo}`);
  assert.ok(Math.max(cima.topo, baixo.topo) < q.altura);
  for (const c of [cima, baixo]) {
    assert.ok(Math.abs((c.esquerda + c.direita) / 2 / q.largura - 0.5) < 0.1, 'imagem fora do centro');
  }
  assert.ok(textos.some((p) => p.y > cima.base && p.y < baixo.topo), 'sem texto entre as duas imagens');
  assert.ok(textos.some((p) => p.y > baixo.base), 'sem texto abaixo da segunda imagem');
});
