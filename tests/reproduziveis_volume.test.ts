// T46 item 15: o volume de música que o REGRAS.md indica deixa o pico em -1 dBTP ou menos. Sem renderizar vídeo.
import { orquestrador, pastaDe } from './projeto_de_teste.ts';
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { MODELO } from './anuncio_modelo_de_teste.ts';
import { PASTA, volumeDe } from './anuncio_som_de_teste.ts';
import { lerRegras, roteirosDasRegras } from './reproduziveis_regras_de_teste.ts';

const CINCO_CENAS = [
  '== a venda_gancho | 2.7s | texto="Bateu a fome?" cobre=creme',
  '== b venda_feed | 4.4s | texto="Sexta chegou." parada="Oi" cobre=amarelo',
  '== c venda_gancho | 3.1s | texto="Hoje tem forno." fundo=amarelo cobre=verde',
  '== d venda_conversa | 4.6s | mensagens="Oi;Abre hoje?;Quero duas;Pode mandar" texto="Peça já." cobre=vermelho',
  '== e venda_oferta | 4.6s | marca="Loja" chamada="Peça agora"',
];

async function conferirPico(texto: string): Promise<void> {
  const faixa = interpretarRoteiro(texto).musica!.arquivo;
  mkdirSync(path.dirname(path.join(PASTA.dados, faixa)), { recursive: true });
  copyFileSync(path.join(PASTA.repositorio, faixa), path.join(PASTA.dados, faixa));

  const criado = await orquestrador.criarProjeto({ roteiroTexto: texto, modoVoz: 'sem_voz', autoAvancarPrevia: false });
  const depois = await orquestrador.avancarOuRetomarProjeto(criado.id, { ateEtapa: 'previa' });
  const { pico } = volumeDe(path.join(pastaDe(depois), 'audio_final.wav'));

  assert.ok(pico <= -1, `${pico} dBTP`);
}

test('T46 item 15: com a linha de musica do REGRAS.md, 5 cenas ficam com pico ate -1 dBTP', async () => {
  const linha = /^musica: arquivo=.*$/m.exec(lerRegras(MODELO))?.[0];
  assert.ok(linha, 'o REGRAS.md nao indica a musica');

  await conferirPico(MODELO.roteiro([linha, ...CINCO_CENAS].join('\n')));
});

test('T46 item 15: cada roteiro do REGRAS.md fica com pico ate -1 dBTP', async (t) => {
  for (const [i, roteiro] of roteirosDasRegras(MODELO).entries()) {
    await t.test(`roteiro ${i + 1}`, () => conferirPico(roteiro));
  }
});
