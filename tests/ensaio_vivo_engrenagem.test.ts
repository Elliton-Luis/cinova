// T49 item 4: o giro da engrenagem só avança. Sem navegador: a pintura é um dublê que guarda o giro pedido.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { test } from 'node:test';

const DUBLES: Record<string, string> = {
  '/efeitos/base/gl.ts': 'export const criarTelaGl = () => ({ textura: () => ({}), quadro: () => (u) => globalThis.giros.push(u.giro) });',
  '/efeitos/base/tela2d.ts': `export const esticar = (_, width, height) => ({ width, height });
export const lerPixels = (c) => new Uint8ClampedArray(c.width * c.height * 4);`,
};
registerHooks({
  load(url, contexto, seguinte) {
    const duble = Object.entries(DUBLES).find(([fim]) => url.endsWith(fim))?.[1];
    return duble ? { format: 'module', source: duble, shortCircuit: true } : seguinte(url, contexto);
  },
});
const { engrenagem } = await import('../perfis/ensaio_vivo/efeitos/engrenagem.ts');

const FPS = 30;

/** O giro em cada quadro de uma cena, com o `s` contado como em cenas/efeito.tsx. */
function girosDaCena(segundos: number): number[] {
  const giros: number[] = [];
  Object.assign(globalThis, { giros });
  const desenhar = engrenagem.montar!({ canvas: {} as HTMLCanvasElement, largura: 480, altura: 270, imagem: {} as HTMLImageElement,
    params: { area: '0.5,0.5,0.3' }, camera: [] });
  const [duracao, ideais] = [segundos * FPS, engrenagem.segundos_ideais];
  const fim = Math.min(ideais, segundos - 0.5) * FPS;
  for (let quadro = 0; quadro < duracao; quadro++) {
    const u = Math.min(1, quadro / fim);
    desenhar({ u, s: u * ideais + Math.max(0, quadro - fim) / FPS, cena: quadro / (duracao - 1) });
  }
  return giros;
}

for (const segundos of [5, 8, 12]) {
  test(`T49: a engrenagem so avanca numa cena de ${segundos} s`, () => {
    const giros = girosDaCena(segundos);
    const volta = giros.findIndex((g, i) => i > 0 && g < giros[i - 1] - 1e-9);

    assert.equal(giros.length, segundos * FPS);
    assert.equal(volta, -1, `o giro volta a partir de ${volta / FPS} s`);
    assert.ok(giros.at(-1)! > 1, `girou só ${giros.at(-1)}`);
  });
}
