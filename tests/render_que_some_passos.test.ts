// T47 comp. 2 a 4: cada passo do quadro parado que não responde, com um dublê do Remotion.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdtempSync } from 'node:fs';
import { registerHooks } from 'node:module';
import path from 'node:path';
import { beforeEach, describe, test } from 'node:test';
import { renderizarQuadrosParados } from '../engine/render/quadros_parados.ts';

type Passo = 'empacotar' | 'baixar' | 'abrir' | 'composicao' | 'quadro' | 'fechar';
type Roteiro = {
  pende: Passo | ''; vezes: number; abertos: number; fechados: number;
  atrasa: boolean; liberar: () => void; // com `atrasa`, o passo só termina quando o teste chama `liberar`
};
const NO_COMECO: Roteiro = { pende: '', vezes: 0, abertos: 0, fechados: 0, atrasa: false, liberar: () => {} };
const roteiro: Roteiro = { ...NO_COMECO };

const comum = `
  const roteiro = globalThis.roteiroDoPasso;
  const passo = (nome, valor) => {
    if (roteiro.pende !== nome || roteiro.vezes === 0) return Promise.resolve(valor);
    roteiro.vezes -= 1;
    return new Promise((pronto) => { if (roteiro.atrasa) roteiro.liberar = () => pronto(valor); });
  };`;
const DUBLES: Record<string, string> = {
  '@remotion/bundler': `${comum}
    export const bundle = () => passo('empacotar', ${JSON.stringify(mkdtempSync(path.join(PASTA_DADOS_TESTE, 'pacote_')))});`,
  '@remotion/renderer': `${comum}
    export const ensureBrowser = () => passo('baixar');
    export const openBrowser = () => passo('abrir', {
      connection: { transport: { websocket: new EventTarget() } },
      close: () => { roteiro.fechados += 1; return passo('fechar'); },
    }).then((navegador) => { roteiro.abertos += 1; return navegador; });
    export const selectComposition = () => passo('composicao', {});
    export const renderStill = () => passo('quadro', {});`,
};
(globalThis as Record<string, unknown>).roteiroDoPasso = roteiro;
registerHooks({
  resolve: (nome, contexto, proximo) =>
    nome in DUBLES ? { url: `passo:${nome}`, shortCircuit: true } : proximo(nome, contexto),
  load: (url, contexto, proximo) =>
    url.startsWith('passo:')
      ? { format: 'module', source: DUBLES[url.slice('passo:'.length)], shortCircuit: true }
      : proximo(url, contexto),
});
process.env.HS_PRAZO_DO_PASSO_MS = '200';

const renderizar = (): Promise<void> => renderizarQuadrosParados({
  entrada: 'entrada.tsx', composicao: 'thumb', publicDir: PASTA_DADOS_TESTE,
  quadros: [{ inputProps: {}, saida: path.join(PASTA_DADOS_TESTE, 'quadro.jpg') }],
});

const DO_NAVEGADOR: [Passo, string][] = [
  ['abrir', 'abrir o navegador'], ['composicao', 'escolher a composição'], ['quadro', 'renderizar o quadro'],
];

describe('T47: passo do quadro parado que não responde', () => {
  beforeEach(() => Object.assign(roteiro, NO_COMECO));

  test('comp. 2: empacotar parado falha com o nome do passo', async () => {
    Object.assign(roteiro, { pende: 'empacotar', vezes: 1 });

    await assert.rejects(renderizar(), { message: /parou no passo "empacotar os arquivos do vídeo"/ });

    assert.equal(roteiro.abertos, 0);
  });

  test('comp. 2: download do navegador parado falha com o nome do passo, sem nova tentativa', async () => {
    Object.assign(roteiro, { pende: 'baixar', vezes: 1 });

    await assert.rejects(renderizar(), { message: /parou no passo "baixar o navegador"/ });

    assert.equal(roteiro.abertos, 0);
  });

  test('comp. 4: o navegador que abre depois do prazo é fechado', async () => {
    Object.assign(roteiro, { pende: 'abrir', vezes: 1, atrasa: true });
    await renderizar();

    roteiro.liberar();
    await new Promise((pronto) => setImmediate(pronto));

    assert.equal(roteiro.abertos, 2);
    assert.equal(roteiro.fechados, 2);
  });

  for (const [passo, nome] of DO_NAVEGADOR) {
    test(`comp. 4: ${passo} parado uma vez tenta de novo com navegador novo`, async () => {
      Object.assign(roteiro, { pende: passo, vezes: 1 });

      await renderizar();

      // Na parada de "abrir", o primeiro navegador nunca existiu.
      assert.equal(roteiro.abertos, passo === 'abrir' ? 1 : 2);
      assert.equal(roteiro.fechados, roteiro.abertos);
    });

    test(`comp. 2: ${passo} parado duas vezes falha com o nome do passo`, async () => {
      Object.assign(roteiro, { pende: passo, vezes: 2 });

      await assert.rejects(renderizar(), { message: new RegExp(`navegador[^]*parou no passo "${nome}"`) });

      assert.equal(roteiro.fechados, roteiro.abertos);
    });
  }

  test('comp. 2: fechar parado não prende o render', async () => {
    Object.assign(roteiro, { pende: 'fechar', vezes: 1 });

    await renderizar();

    assert.equal(roteiro.fechados, 1);
  });
});
