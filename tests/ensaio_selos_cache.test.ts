// T26 comp. 15 e "Nunca": o que refaz a imagem, e o roteiro antigo.
import { PASTA_DADOS_TESTE, PRINT, ensaio, fala, gravarCor, hashes, logo, montar, noAcervo, print, type CenaDeSelo, type Opcoes } from './ensaio_selos_de_teste.ts';
import assert from 'node:assert/strict';
import path from 'node:path';
import { test } from 'node:test';
import type { PerfilVideo } from '../engine/contratos.ts';

const FALAS = fala('veja o que houve agora mesmo');
const NEUTRA: CenaDeSelo = { falas: fala('nada de novo') };
const tres = (selos: string[]): CenaDeSelo[] => [NEUTRA, { selos, falas: FALAS }, NEUTRA];
const de = (cenas: CenaDeSelo[], o?: Opcoes) => hashes(montar(cenas, o));
const mudadas = (a: string[], b: string[]) => a.flatMap((h, i) => (h === b[i] ? [] : [i]));

gravarCor(noAcervo('originais', 'selos', 'outro.png'), '0x00FF00', '800x500');

test('T26 comp. 15: mudar um selo refaz so a cena dele', async (t) => {
  const base = de(tres([print('veja')]));
  const casos: [string, string[]][] = [
    ['sem o selo', []],
    ['outra imagem', ['imagem="originais/selos/outro.png" quando="veja"']],
    ['outra palavra', [print('agora')]],
    ['outro lugar', [print('veja', 'lugar=centro')]],
    ['com ate', [print('veja', 'ate="agora"')]],
    ['logo no lugar do print', [logo('netflix', 'veja')]],
    ['mais um selo', [print('veja'), logo('netflix', 'agora')]],
  ];
  for (const [nome, selos] of casos) {
    await t.test(nome, () => assert.deepEqual(mudadas(base, de(tres(selos))), [1]));
  }
});

test('T26 comp. 15: trocar o arquivo do print refaz so a cena dele', () => {
  const cenas = tres([print('veja')]);
  const antes = de(cenas);

  gravarCor(path.join(PASTA_DADOS_TESTE, PRINT), '0x0000FF', '900x600');

  assert.deepEqual(mudadas(antes, de(cenas)), [1]);
});

test('T26 comp. 15: o logo automatico que sai refaz so a cena dele', () => {
  const cenas = [NEUTRA, { falas: fala('a netflix subiu') }, NEUTRA];

  assert.deepEqual(mudadas(de(cenas), de(cenas, { cabecalho: ['logos: nenhum'] })), [1]);
});

test('T26 comp. 15: o logo automatico que muda de cena refaz as duas e nenhuma outra', () => {
  const cenas = (primeira: string): CenaDeSelo[] =>
    [{ falas: fala(primeira) }, { falas: fala('depois a netflix caiu') }, NEUTRA];

  assert.deepEqual(mudadas(de(cenas('a netflix subiu')), de(cenas('a empresa subiu'))), [0, 1]);
});

test('T26 comp. 15: sons=nenhum cala o selo sem refazer a imagem', () => {
  const cena = (params: string) => [{ params, selos: [print('veja')], falas: FALAS }];

  assert.deepEqual(de(cena('texto="Ideia" sons=nenhum')), de(cena('texto="Ideia"')));
});

test('T26 Nunca: roteiro sem selo e sem empresa citada sai como num perfil sem selos', () => {
  const { selos, ...semBloco } = ensaio() as PerfilVideo & { selos?: unknown };
  const cenas: CenaDeSelo[] = [
    { falas: fala('o que vem depois nao muda'), params: 'texto="Ideia" resposta="Nada"' },
    { tipo: 'ensaio_imagem_texto', params: 'titulo="Ler" carimbo="VERDADE"', falas: fala('ler muda a cabeca') },
    { falas: fala('fim de conversa'), sons: ['impacto 1'] },
  ];
  const com = montar(cenas);
  const sem = montar(cenas, { perfil: semBloco as PerfilVideo });

  assert.deepEqual([com.cenas, com.sons], [sem.cenas, sem.sons]);
  assert.deepEqual(hashes(com), hashes(sem));
});
