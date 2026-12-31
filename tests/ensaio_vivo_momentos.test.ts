// T49 item 22: o limite de momentos fortes é 3 + a parte inteira de (duração - 120 s) / 90 s, no mínimo 3. Sem render.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { comEfeito } from './efeitos_vivo_de_teste.ts';

const CALMA = 'vivo_quadro | corte 8s | imagem="obra.png"';
const forte = (efeito: string) => `vivo_quadro | corte 8s | ${comEfeito(efeito)}`;
const troca = (recorte: string, extra = '') => `vivo_troca | corte 8s | imagem="mundo.png" recorte="${recorte}" ${extra}`;

/** Os avisos de momento de um vídeo com essas cenas. */
function sobreMomento(cenas: string[]): string[] {
  const texto = ['titulo: Momentos', 'perfil: ensaio_vivo', 'musica: nenhuma',
    ...cenas.map((c, i) => `== cena_${i} ${c}`), ''].join('\n');
  const r = validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil('ensaio_vivo'), 'sem_voz');
  assert.deepEqual(r.erros, [], 'o aviso nunca recusa');
  return r.avisos.filter((a) => /momento/i.test(a));
}
/** `n` cenas calmas, com as fortes nas posições dadas. */
const video = (n: number, fortes: Record<number, string>) => Array.from({ length: n }, (_, i) => fortes[i] ?? CALMA);

// Sem voz e sem fala, a duração do vídeo é a soma escrita: 15 cenas são 2 min e 75 são 10 min.
const EFEITOS = ['quebra', 'fogo', 'lanterna', 'esboco', 'chao_cai', 'poeira', 'engrenagem', 'multidao', 'quebra'];
/** `quantos` momentos, com uma ou mais cenas calmas entre eles. */
const espacados = (cenas: number, quantos: number) => video(cenas,
  Object.fromEntries(Array.from({ length: quantos }, (_, i) => [i * 3, forte(EFEITOS[i])])));

for (const [duracao, cenas, limite] of [['2 minutos', 15, 3], ['10 minutos', 75, 8]] as const) {
  test(`T49 item 22: em ${duracao}, ${limite} momentos nao avisam e ${limite + 1} avisam`, () => {
    assert.deepEqual(sobreMomento(espacados(cenas, limite)), []);
    assert.ok(sobreMomento(espacados(cenas, limite + 1)).length > 0);
  });
}

test('T49 item 22: em video curto, o minimo e 3 momentos', () => {
  assert.deepEqual(sobreMomento(video(5, { 0: forte('quebra'), 2: forte('lanterna'), 4: forte('esboco') })), []);
});

test('T49 item 22: 2 cenas seguidas com momento forte avisam', () => {
  assert.ok(sobreMomento(video(15, { 3: forte('quebra'), 4: forte('lanterna') })).length > 0);
});

// Com o par contando 1, são 3 momentos em 2 min.
const comPar = (recorte: string) => video(15, {
  0: forte('quebra'), 4: forte('chao_cai'), 5: troca(recorte, 'aureola="0.5,0.3,0.1"'), 10: forte('lanterna'),
});

test('T49 item 22: chao_cai e a troca com o mesmo recorte contam como 1, com a aureola junto', () => {
  assert.deepEqual(sobreMomento(comPar('figura.png')), []);
});

test('T49 item 22: chao_cai e a troca com outro recorte sao 2 momentos seguidos', () => {
  assert.ok(sobreMomento(comPar('outra.png')).length > 0);
});
