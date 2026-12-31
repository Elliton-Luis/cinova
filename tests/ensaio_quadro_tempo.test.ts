// T10 comp. 15 e 16: o que entra cedo, o que não segura o resto e o que termina antes do fim, medido no quadro.
import {
  assertDiferentes, assertIguais, falaCom, linhaDoTempo, prepararQuadros, quadro,
} from './quadro_de_teste.ts';
import { test } from 'node:test';

prepararQuadros();

const desenhar = (cena: string, falas: [string, number][], frame: number) =>
  quadro(linhaDoTempo(cena, falas.length ? falaCom(...falas) : []), frame);

test('T10 comp. 15: texto vazio da comparacao nao atrasa o carimbo dito cedo', async () => {
  const cena = 'ensaio_comparacao | 8s | esq_titulo="Muro"';
  const fala: [string, number][] = [['muro', 0], ['selo', 10]];

  const com = await desenhar(`${cena} carimbo="selo"`, fala, 30);

  assertDiferentes(com, await desenhar(cena, fala, 30), 'com e sem carimbo no quadro 30');
});

test('T10 comp. 15: o destaque do titulo nao segura o texto', async () => {
  const cena = 'ensaio_imagem_texto | 8s | titulo="O fim" destaque="fim"';
  const fala: [string, number][] = [['porta', 0]];

  const cedo = await desenhar(`${cena} texto="Porta aberta"`, fala, 30);

  await assertIguais(cedo, await desenhar(`${cena} texto="Porta aberta"`, [...fala, ['fim', 150]], 30), 'destaque tarde');
  assertDiferentes(cedo, await desenhar(cena, fala, 30), 'com e sem texto');
});

test('T10 comp. 15: o chapeu entra no comeco, com o titulo', async () => {
  const cena = 'ensaio_imagem_texto | 8s | titulo="O fim" texto="Nada dura"';
  const fala: [string, number][] = [['nada', 0], ['roma', 150]];

  const com = await desenhar(`${cena} chapeu="Roma"`, fala, 30);

  assertDiferentes(com, await desenhar(cena, fala, 30), 'com e sem chapeu no quadro 30');
});

// [nome, cena de 4 s (96 quadros), a palavra que chega no último instante]
const NO_FIM: [string, string, string][] = [
  ['item de ramo', 'ensaio_mapa | 4s | centro="Poder" ramos="Igreja: dogma, altar"', 'altar'],
  ['sublinhado da frase', 'ensaio_frase | 4s | texto="Todo muro cai" destaque="cai"', 'cai'],
  ['carimbo', 'ensaio_comparacao | 4s | esq_titulo="Muro" carimbo="selo"', 'selo'],
  ['evento', 'ensaio_linha_tempo | 4s | eventos="1277|Censura;1323|Resposta"', 'resposta'],
  ['texto', 'ensaio_imagem_texto | 4s | titulo="O fim" texto="Porta aberta"', 'porta'],
];

test('T10 comp. 16: o que e dito no fim da cena termina de entrar antes do fim', async (t) => {
  for (const [nome, cena, palavra] of NO_FIM) {
    await t.test(nome, async () => {
      const noFim = await desenhar(cena, [[palavra, 94]], 95);

      await assertIguais(noFim, await desenhar(cena, [[palavra, 0]], 95), 'dito no fim e dito no começo');
    });
  }
});
