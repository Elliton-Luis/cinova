// T31 comp. 10a, 11, 15 e "Nunca": com render real, a cena anterior fica na tela quando precisa.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { junto, prepararAuditoria, tela, type Tela } from './auditoria_de_teste.ts';
import { FPS, ensaio, textoDoRoteiro, type Cena } from './ensaio_som_de_teste.ts';
import type { AlinhamentoCenaUnico } from '../engine/audio/adaptadores_voz.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';

prepararAuditoria();

/** A linha do tempo com a fala alinhada: cada palavra no segundo dado, contado do começo da cena. */
function linhaComFala(cenas: Cena[]): TimelineProjeto {
  let inicio = 0;
  const alinhadas: AlinhamentoCenaUnico[] = cenas.map((c, i) => {
    const [de, ate] = [inicio, inicio + c.segundos!];
    inicio = ate;
    const palavras = c.falas!.map(([, s]): [number, number] => [de + s, de + s + 0.1]);
    return { id: `c${i}`, inicio_s: de, fim_s: ate, fala_inicio_s: de, fala_fim_s: ate, palavras };
  });
  const audio = { modo: 'externo' as const, arquivoAbsoluto: 'voz.wav', duracao_s: inicio, metodo: 'teste', cenas: alinhadas };
  const tl = montarTimelineProjeto(interpretarRoteiro(textoDoRoteiro(cenas)), ensaio(), audio, (n) => n);
  return { ...tl, sons: [] };
}

test('T31 comp. 10a, 11 e 15: a cena anterior fica na tela so enquanto precisa', async () => {
  // A cena nova só tem o chapéu até 1,25 s, quando a fala diz "Bravo".
  const vazio = linhaComFala([
    { segundos: 4, params: 'texto="Alfa"', falas: [['Alfa', 0.5]] },
    { segundos: 6, params: 'chapeu="Selo" texto="Bravo" quando_texto="Bravo"', falas: [['Bravo', 1.25]] },
  ]);
  // A citação termina de ser dita no fim da cena: sem a cena segurada, fica menos de 1,2 s completa.
  const citacao = linhaComFala([
    { segundos: 4, params: 'texto="Quero viver perguntando" citacao=true', falas: [['Quero', 2.6], ['viver', 3], ['perguntando', 3.5]] },
    { segundos: 6, params: 'texto="Bravo"', falas: [['Bravo', 0.25]] },
  ]);
  const inicioNovo = 4 * FPS;

  const segurada = junto(await tela(vazio, inicioNovo + 24));
  const depois = junto(await tela(vazio, inicioNovo + 60));
  const citada = junto(await tela(citacao, inicioNovo + 8));
  const seguinte = junto(await tela(citacao, inicioNovo + 30));

  assert.match(segurada, /alfa/, `comp. 10a e 11: 1 s depois do corte a tela está: "${segurada}"`);
  assert.match(depois, /bravo/);
  assert.doesNotMatch(depois, /alfa/);
  assert.match(citada, /perguntando/, `comp. 15: a citação sumiu cedo: "${citada}"`);
  assert.match(seguinte, /bravo/, `comp. 15: o texto seguinte ficou coberto: "${seguinte}"`);
  assert.doesNotMatch(seguinte, /perguntando/);
  assert.deepEqual([vazio.duracao, citacao.duracao], [10 * FPS, 10 * FPS]);
});

/** Centro horizontal (0 a 1) das imagens que não cobrem o quadro todo. */
const centros = (t: Tela): number[] => t.imagens
  .filter((c) => c.l < t.largura * 4 * 0.9).map((c) => (c.x + c.l / 2) / (t.largura * 4));

test('T31 comp. 10b: a obra espera no centro e vai para o lado quando o texto chega', async () => {
  const obra = linhaComFala([{
    tipo: 'ensaio_imagem_texto', segundos: 6, params: 'imagem="claro.png" texto="Bravo" quando_texto="Bravo"',
    falas: [['um', 0], ['Bravo', 3]],
  }]);

  const [cedo, depois] = [centros(await tela(obra, FPS)), centros(await tela(obra, 5 * FPS))];

  assert.ok(cedo.length > 0 && cedo.every((x) => Math.abs(x - 0.5) < 0.08), `obra antes do texto: ${cedo}`);
  assert.ok(depois.length > 0 && depois.every((x) => Math.abs(x - 0.5) > 0.12), `obra com o texto: ${depois}`);
});
