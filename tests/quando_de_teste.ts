// Base dos testes de quando_: para cada elemento, o quadro com só ele atrasado tem de mudar.
import { assertDiferentes, falaCom, linhaDoTempo, quadro } from './quadro_de_teste.ts';
import { test } from 'node:test';

// Cena de 8 s (192 quadros): "agora" é dita no começo e "depois" perto do fim.
const FALA: [string, number][] = [['agora', 0], ['depois', 170]];
// Por cena: os parâmetros, os quando_ simples e as listas com o número de itens.
export type CenaComQuando = [string, string, string[], [string, number][]];

/** O parâmetro a mudar e o valor de todos os quando_, com só aquele item atrasado. */
function variantes(simples: string[], listas: [string, number][]): [string, string][] {
  const escrever = (atrasado: string) => [
    ...simples.map((nome) => `quando_${nome}="${atrasado === nome ? 'depois' : 'agora'}"`),
    ...listas.map(([nome, total]) => {
      const itens = Array.from({ length: total }, (_, i) => (atrasado === `${nome} ${i}` ? 'depois' : 'agora'));
      return `quando_${nome}="${itens.join(';')}"`;
    }),
  ].join(' ');
  const itens = listas.flatMap(([nome, total]) => Array.from({ length: total }, (_, i) => `${nome} ${i}`));
  return [['', escrever('')], ...[...simples, ...itens].map((n): [string, string] => [n, escrever(n)])];
}

export function testarQuando(cenas: CenaComQuando[]): void {
  test('T10 comp. 3c: cada cena usa o quando_ de cada elemento', async (t) => {
    for (const [tipo, params, simples, listas] of cenas) {
      const [[, todosCedo], ...mudadas] = variantes(simples, listas);
      const desenharCom = (quandos: string) =>
        quadro(linhaDoTempo(`${tipo} | 8s | ${params} ${quandos}`, falaCom(...FALA)), 100);
      const base = await desenharCom(todosCedo);
      for (const [nome, quandos] of mudadas) {
        await t.test(`${tipo}: ${nome}`, async () => assertDiferentes(base, await desenharCom(quandos)));
      }
    }
  });
}
