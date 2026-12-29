// T38: quais filme=troca têm som. Lê só a timeline, sem render nem mixagem.
import { cena, gravarSonsDeMentira, roteiroDe } from './som_do_filme_de_teste.ts';
import { PASTA_DADOS_TESTE, FPS, gravarVoz, pastaNova } from './ensaio_som_de_teste.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import { montarTimelineDoProjeto } from '../engine/ciclo/timeline_do_projeto.ts';
import type { ManifestoProjeto, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { listarQuadrosDeTroca } from '../engine/roteiro/filme_antigo.ts';

before(gravarSonsDeMentira);

function montar(cenas: string[]): Promise<TimelineProjeto> {
  const manifesto = { modo_voz: 'sem_voz', idioma: 'pt-br', caminhos: {} } as unknown as ManifestoProjeto;
  return montarTimelineDoProjeto(manifesto, roteiroDe(cenas), carregarPerfil('ensaio_escuro'), pastaNova());
}

/** Cenas de um vídeo de `total` segundos, com filme=troca em cada segundo da lista. */
function comTrocas(total: number, trocas: number[]): string[] {
  const cortes = [0, ...trocas, total];
  return cortes.slice(0, -1).map((de, i) => cena(`c${i}`, cortes[i + 1] - de, i ? 'filme=troca' : ''));
}

const inicios = (t: TimelineProjeto, nome: string): number[] => (t.sons_do_filme ?? [])
  .filter((j) => j.arquivo.endsWith(`${nome}.wav`)).map((j) => j.inicio / FPS).sort((a, b) => a - b);

// O último projetor_rodando é o do fim, 3 s antes do fim do vídeo.
const CASOS: [string, number, number[], number[]][] = [
  ['comp. 2: video de menos de 2 min com duas trocas so tem o fim', 119, [40, 80], [116]],
  ['comp. 2: troca a 59,9 s do fim num video de 119,9 s e muda', 120 - 2 / FPS, [60], [117 - 2 / FPS]],
  ['comp. 2: troca a exatos 60 s das duas pontas tem som', 120, [60], [60, 117]],
  ['comp. 2: troca a 59,9 s do comeco e muda', 180, [59.9], [177]],
  ['comp. 2: troca a exatos 60 s do comeco tem som', 180, [60], [60, 177]],
  ['comp. 2: troca a exatos 60 s do fim tem som', 180, [120], [120, 177]],
  ['comp. 2: troca a 59,9 s do fim e muda', 180, [120.1], [177]],
  ['comp. 2: troca a exatos 60 s da troca com som tem som', 240, [60, 120], [60, 120, 237]],
  ['comp. 2: troca a 59,9 s da troca com som e muda', 240, [60, 119.9], [60, 237]],
  ['comp. 2: troca muda no comeco nao conta como ultima com som', 180, [30, 60], [60, 177]],
  ['comp. 2: troca muda no meio nao conta como ultima com som', 240, [60, 90, 120], [60, 120, 237]],
  ['comp. 3: no maximo 2 trocas tem som', 360, [60, 120, 180, 240, 300], [60, 120, 357]],
  ['comp. 4: a primeira troca que cumpre a distancia ganha o som', 240, [70, 100, 130], [70, 130, 237]],
];

for (const [nome, total, trocas, esperado] of CASOS) {
  test(`T38 ${nome}`, async () => {
    const t = await montar(comTrocas(total, trocas));

    // Um segundo quebrado cai no quadro mais próximo.
    const quadros = (s: number[]) => s.map((v) => Math.round(v * FPS));
    assert.deepEqual(quadros(inicios(t, 'projetor_rodando')), quadros(esperado));
  });
}

test('T38 comp. 1: o comeco e o fim continuam com o som num video com trocas mudas', async () => {
  const t = await montar(comTrocas(100, [30, 70]));

  assert.deepEqual(inicios(t, 'projetor_ligando'), [0]);
  assert.deepEqual(inicios(t, 'chiado_de_filme'), [0, 97]);
  assert.deepEqual(inicios(t, 'projetor_rodando'), [97]);
});

test('T38 comp. 5 e "Nunca": a imagem mantem o escorregao em toda troca, com som ou sem', async () => {
  const t = await montar(comTrocas(300, [30, 60, 90, 120, 180, 240]));

  assert.deepEqual(listarQuadrosDeTroca(t).map((q) => q / FPS), [30, 60, 90, 120, 180, 240]);
});

test('T38 comp. 6: a distancia conta do quadro em que a troca aparece, nao do inicio da cena', async () => {
  const pasta = pastaNova();
  const voz = path.join(pasta, 'originais', 'voz.wav');
  gravarVoz(voz, [[1, 3]], 130);
  // A cena c1 começa em 59,5 s, mas a anterior fica na tela até a fala de c1, depois de 60 s.
  const roteiro = roteiroDe([`${cena('c0', 59.5)}\nIdeia`, `${cena('c1', 70.5, 'quando_texto="Ideia" filme=troca')}\nIdeia`]);
  const audio = {
    modo: 'externo' as const, arquivoAbsoluto: voz, duracao_s: 130, metodo: 'teste',
    cenas: [
      { id: 'c0', inicio_s: 0, fim_s: 59.5, fala_inicio_s: 1, fala_fim_s: 3, palavras: [[1, 1.2] as [number, number]] },
      { id: 'c1', inicio_s: 59.5, fim_s: 130, fala_inicio_s: 60.25, fala_fim_s: 62, palavras: [[60.25, 60.5] as [number, number]] },
    ],
  };

  const t = montarTimelineProjeto(roteiro, carregarPerfil('ensaio_escuro'), audio,
    (n) => path.join(PASTA_DADOS_TESTE, 'assets', 'sons', `${n}.wav`));

  const troca = listarQuadrosDeTroca(t)[0] / FPS;
  assert.ok(troca >= 60, `o preparo não segurou a cena anterior: troca em ${troca} s`);
  assert.deepEqual(inicios(t, 'projetor_rodando'), [troca, 127]);
});

describe('T38 "Nunca": o pedido com ~ projetor_rodando nao e barrado', () => {
  for (const [nome, total, segundo] of [['perto do comeco', 20, 8], ['num video longo, perto do fim', 180, 150]] as const) {
    test(`T38 Nunca: o pedido toca numa troca muda ${nome}`, async () => {
      const t = await montar([cena('c0', segundo), `${cena('c1', total - segundo, 'filme=troca')}\n~ projetor_rodando 0 d3`]);

      assert.deepEqual(t.sons.map((s) => [s.inicio, s.duracao]), [[segundo * FPS, 3 * FPS]]);
      assert.deepEqual(inicios(t, 'projetor_rodando'), [total - 3]);
    });
  }
});

test('T38 comp. 7: o REGRAS.md e o guia mandam marcar so na mudanca real de topico', () => {
  for (const arquivo of [['perfis', 'ensaio_escuro', 'REGRAS.md'], ['docs', 'guia_agente.md']]) {
    const texto = readFileSync(path.resolve(import.meta.dirname, '..', ...arquivo), 'utf-8');
    assert.match(texto, /mudança\s+real\s+de\s+tópico|tópico\s+muda\s+de\s+verdade/i, arquivo.join('/'));
    assert.match(texto, /sistema\s+escolhe\s+quais/i, arquivo.join('/'));
  }
});
