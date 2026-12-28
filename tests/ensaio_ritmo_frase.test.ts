// T31 comp. 1 a 5, 7 e 8: o ritmo das palavras da frase e o texto que chega tarde. Testes puros, a 24 fps.
import { FPS, sonsDe } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  entradasDaDefinicao, entradasDaImagem, entradasDaImagemTexto, temposDaFrase,
} from '../perfis/ensaio_escuro/cenas/tempos_das_cenas.ts';

/** As palavras da fala, cada uma no quadro dado, contado do começo da cena. */
const fala = (texto: string, quadros: number[]) => texto.split(' ').map((t, i) => ({ texto: t, inicio: quadros[i], fim: quadros[i] + 4 }));
const cena = (segundos: number) => ({ duracao: Math.round(segundos * FPS), fps: FPS });
const frase = (params: Record<string, string>, ditas: ReturnType<typeof fala>, segundos = 10) =>
  temposDaFrase(params, ditas, cena(segundos));
const inicios = (r: ReturnType<typeof temposDaFrase>): number[] => r.frase.map((p) => p.inicio);
const passos = (q: number[]): number[] => q.slice(1).map((x, i) => x - q[i]);

test('T31 comp. 1: espera maior que 1 s faz as palavras entrarem a cada 0,25 s', async (t) => {
  // Cena, duração em s, palavra presa e a espera medida em s (tabela do contrato).
  const casos: [string, number, string, number][] = [
    ['armadilha', 13.3, 'Planos', 6.3], ['youtube_amigos', 10.8, 'Amigos', 6.4],
    ['netflix_bloqueio', 7.9, 'Proibiu', 4.0], ['youtube_casa', 10.2, 'Família', 3.9],
  ];
  for (const [nome, segundos, presa, espera] of casos) {
    await t.test(nome, () => {
      const texto = `${presa} dividiam a conta`;
      const depois = Math.round((0.25 + espera) * FPS);

      const q = inicios(frase({ texto }, fala(texto, [6, depois, depois + 8, depois + 16]), segundos));

      assert.deepEqual(passos(q), [6, 6, 6], `${q}`);
      assert.ok(q[0] <= 1.5 * FPS, `${q}`);
    });
  }
});

test('T31 comp. 1: a espera no meio da frase tambem muda o ritmo de todas as palavras', () => {
  const q = inicios(frase({ texto: 'um dois tres quatro' }, fala('um dois tres quatro', [6, 18, 90, 100])));

  assert.deepEqual(passos(q), [6, 6, 6], `${q}`);
});

test('T31 comp. 1: espera de 1 s e um quadro ja muda o ritmo', () => {
  const q = inicios(frase({ texto: 'um dois tres' }, fala('um dois tres', [6, 31, 43])));

  assert.deepEqual(passos(q), [6, 6], `${q}`);
});

test('T31 comp. 2: esperas de ate 1 s seguem a fala como hoje', async (t) => {
  const casos: [string, number[], number[]][] = [
    ['menores que 1 s', [12, 24, 44], [6, 24, 44]],
    ['de 1 s exato', [6, 30, 54], [6, 30, 54]],
  ];
  for (const [nome, ditos, esperado] of casos) {
    await t.test(nome, () => {
      assert.deepEqual(inicios(frase({ texto: 'um dois tres' }, fala('um dois tres', ditos))), esperado);
    });
  }
});

const COM_MARCO = 'um dois tres marco';

test('T31 comp. 3: com quando_texto a frase comeca na palavra pedida', () => {
  const r = frase({ texto: 'um dois tres', quando_texto: 'marco' }, fala(COM_MARCO, [6, 12, 18, 30]));

  assert.equal(inicios(r)[0], 30);
  assert.ok(passos(inicios(r)).every((p) => p >= 0 && p <= FPS), `${inicios(r)}`);
});

test('T31 comp. 3: sem imagem o comeco pedido por quando_texto nao passa de 1,5 s', () => {
  const r = frase({ texto: 'um dois tres', quando_texto: 'marco' }, fala(COM_MARCO, [6, 12, 18, 120]));

  assert.ok(inicios(r)[0] <= 36, `${inicios(r)}`);
});

test('T31 comp. 3: com imagem quando_texto passa de 1,5 s', () => {
  const params = { texto: 'um dois tres', imagem: 'originais/a.png', quando_texto: 'marco' };

  const r = frase(params, fala(COM_MARCO, [6, 12, 18, 120]));

  assert.equal(inicios(r)[0], 120);
});

test('T31 comp. 11: o chapeu nao entra sozinho: espera o texto', () => {
  const r = frase({ chapeu: 'Motivo', texto: 'um dois tres', quando_texto: 'marco' }, fala(COM_MARCO, [6, 12, 18, 30]));

  assert.equal(r.emChapeu, inicios(r)[0]);
  assert.equal(r.emChapeu, 30);
});

const PERGUNTA = 'Pensar com certeza? Não.';

test('T31 comp. 4: a resposta continua no quadro em que e dita', () => {
  const r = frase({ texto: 'Pensar com certeza?', resposta: 'Não.' }, fala(PERGUNTA, [6, 100, 112, 160]));

  assert.deepEqual(passos(inicios(r)), [6, 6]);
  assert.equal(r.emResposta, 160);
});

test('T31 comp. 4: a resposta dita antes da frase completa espera a frase', () => {
  const r = frase({ texto: 'Pensar com certeza?', resposta: 'Não.' }, fala('Pensar Não. com certeza?', [6, 7, 20, 32]));

  assert.ok(r.emResposta >= Math.max(...inicios(r)), `${r.emResposta} / ${inicios(r)}`);
});

test('T31 comp. 4: o risco continua preso a fala e nunca entra antes de a frase estar completa', async (t) => {
  const texto = 'Não é verdade nova';
  const casos: [string, string, number[], (em: number, ultima: number) => boolean][] = [
    ['dito depois da frase completa', 'nova', [6, 100, 110, 130], (em) => em === 130],
    ['dito antes da frase completa', 'Não', [6, 100, 110, 130], (em, ultima) => em >= ultima && em < 100],
  ];
  for (const [nome, risco, ditos, vale] of casos) {
    await t.test(nome, () => {
      const r = frase({ texto, risco }, fala(texto, ditos));
      const ultima = Math.max(...inicios(r));

      assert.deepEqual(passos(inicios(r)), [6, 6, 6]);
      assert.ok(vale(r.risco!.em, ultima), `risco em ${r.risco!.em}, frase ${inicios(r)}`);
    });
  }
});

test('T31 comp. 5: o som do risco toca no mesmo quadro do desenho, tambem no ritmo igual', () => {
  const texto = 'Não é verdade nova';
  const segundos = [0.25, 5, 5.5, 6];
  const palavras = fala(texto, segundos.map((s) => s * FPS));
  const desenho = frase({ texto, risco: 'Não' }, palavras);

  const sons = sonsDe([{
    params: `texto="${texto}" risco="Não"`,
    falas: palavras.map((p, i): [string, number] => [p.texto, segundos[i]]),
  }]);

  const ultima = Math.max(...inicios(desenho));
  assert.ok(desenho.risco!.em >= ultima && desenho.risco!.em < 3 * FPS, `risco em ${desenho.risco!.em}, frase ${inicios(desenho)}`);
  assert.deepEqual(sons.filter(([n]) => n === 'caneta_papel'), [['caneta_papel', desenho.risco!.em]]);
});

/** O último quadro em que um texto pode entrar para ficar 1,5 s, ou 0,3 s por palavra, até o corte. */
const limite = (segundos: number, palavras: number): number =>
  Math.floor((segundos - Math.max(1.5, 0.3 * palavras)) * FPS);
const DEZ = 'um dois tres quatro cinco seis sete oito nove dez';
const tarde = (quadro: number) => [{ texto: 'marco', inicio: quadro, fim: quadro + 4 }];
// Nas listas entradasDa*, o texto de apoio é o 4.º quadro. Os outros são de elementos ausentes ou do começo.
const apoioEm = (entradas: number[]): number[] => [entradas[3]];

test('T31 comp. 7: o texto dito no fim da cena e adiantado', async (t) => {
  const apoio = { imagem: 'originais/a.png', texto: 'marco' };
  const longo = { imagem: 'originais/a.png', texto: DEZ, quando_texto: 'marco' };
  const casos: [string, () => number[], number][] = [
    ['steam_contrario', () => apoioEm(entradasDaImagemTexto(apoio, tarde(331), cena(14.5))), limite(14.5, 1)],
    ['youtube_familia', () => apoioEm(entradasDaImagemTexto(apoio, tarde(230), cena(10.8))), limite(10.8, 1)],
    ['dez palavras com quando_', () => apoioEm(entradasDaImagemTexto(longo, tarde(220), cena(10))), limite(10, 10)],
    ['ensaio_imagem', () => apoioEm(entradasDaImagem(apoio, tarde(230), cena(10))), limite(10, 1)],
    ['ensaio_definicao', () => apoioEm(entradasDaDefinicao({ termo: 'Calma', texto: 'marco' }, tarde(230), cena(10))), limite(10, 1)],
    ['frase', () => inicios(frase({ texto: DEZ, quando_texto: 'marco', imagem: 'originais/a.png' }, tarde(220))), limite(10, 10)],
    ['resposta', () => [frase({ texto: 'um', resposta: 'marco' }, fala('um marco', [6, 234])).emResposta], limite(10, 1)],
  ];
  for (const [nome, entradas, maximo] of casos) {
    await t.test(nome, () => {
      const q = entradas();

      assert.ok(q.every((x) => x <= maximo), `${q}: o limite é ${maximo}`);
    });
  }
});

test('T31 comp. 7: o texto que a fala pede cedo o bastante continua na fala', () => {
  const q = entradasDaImagemTexto({ imagem: 'originais/a.png', texto: 'marco' }, tarde(120), cena(14.5));

  assert.equal(q[3], 120);
});

test('T31 comp. 8: a citacao dita no fim da cena continua a seguir a fala', () => {
  const params = { texto: 'Quero viver perguntando', citacao: 'true' };

  const q = inicios(frase(params, fala(params.texto, [200, 210, 220]), 10));

  assert.deepEqual(q.slice(1), [210, 220]);
});
