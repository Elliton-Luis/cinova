// T11 comp. 4: a medida da linha que sobe de trás de uma máscara.
import {
  assertDiferentes, assertIguais, caixa, falaCom, lerPixels, linhaDoTempo, quadro,
} from './quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

// [nome, cena sem a linha, a linha, a fala que a chama, quadros: subindo, 0,6 s depois do começo, sem a linha]
export type Caso = [string, string, string, [string, number] | null, [number, number]];
// Com quando_, a linha entra com "porta" no quadro 40. O nome do canal entra no começo da cena, até o quadro 7.
// O recorte da máscara fica um pouco abaixo da última letra: folga de poucos pontos.
const FOLGA_DA_MASCARA = 6;

const mudados = (a: Buffer, b: Buffer) => {
  const [x, y] = [lerPixels(a), lerPixels(b)];
  return Array.from({ length: x.length / 3 }, (_, i) => i)
    .filter((i) => Math.abs(x[i * 3] - y[i * 3]) + Math.abs(x[i * 3 + 1] - y[i * 3 + 1]) > 60)
    .map((i) => ({ x: i % 480, y: Math.floor(i / 480), r: 0, g: 0, b: 0 }));
};

export function testarMascara(CENAS: Caso[]): void {
  test('T11 comp. 4: a linha sobe mascarada e esta inteira 0,6 s depois', async (t) => {
    for (const [nome, cena, linha, palavra, [subida, prontaEm]] of CENAS) {
      await t.test(nome, async () => {
        const desenhar = (params: string, frame: number, quando = palavra?.[1] ?? 0) =>
          quadro(linhaDoTempo(`${cena} ${params}`, palavra ? falaCom([palavra[0], quando]) : []), frame);
        const [subindo, pronta, fim] = [await desenhar(linha, subida), await desenhar(linha, prontaEm), await desenhar(linha, 100)];
        // A mesma cena sem a linha (ainda por entrar, ou sem o parâmetro): o resto do desenho não muda.
        const semLinha = (frame: number) => (palavra ? desenhar(linha, frame, 120) : desenhar('', frame));

        await assertIguais(pronta, fim, '0,6 s depois');
        assertDiferentes(subindo, fim, 'durante a subida');
        const final = caixa(mudados(fim, await semLinha(100)));
        const fora = mudados(subindo, await semLinha(subida))
          .filter((p) => p.y > final.base + FOLGA_DA_MASCARA || p.y < final.topo - FOLGA_DA_MASCARA);
        assert.equal(fora.length, 0, `${fora.length} pontos fora da máscara`);
      });
    }
  });
}
