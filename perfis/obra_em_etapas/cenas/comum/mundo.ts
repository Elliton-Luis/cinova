// Onde o mundo da obra fica na tela. No mundo, x=0 é o eixo da obra e y=0 é o chão.
import type { Obra } from './parametros.ts';
import { entre, trecho } from './ritmo.ts';

export type Formato = {
  largura: number; altura: number; u: number;
  meia: number; // meia largura onde o cenário e as máquinas se arrumam, em unidades do mundo
  deitado: boolean;
};

export type Camera = { chao: number; escala: number };

export function formatoDaTela(largura: number, altura: number): Formato {
  const deitado = largura > altura;
  return { largura, altura, u: Math.min(largura, altura) / 1080, meia: deitado ? 760 : 515, deitado };
}

// Deitado: perto do corte do solo até a etapa 2; na etapa 3 o quadro recua até a obra inteira.
const PERTO: Camera = { escala: 1.48, chao: 650 };
const LONGE: Record<Exclude<Obra, 'rua'>, Camera> = { casa: { escala: 1.22, chao: 855 }, predio: { escala: 1.08, chao: 815 } };
const EM_PE: Camera = { escala: 1.048, chao: 1440 };

// Na rua, o quadro fica sempre perto: a pista e as casas enchem a tela.
const RUA: Camera = { escala: 1.55, chao: 740 };
const RUA_EM_PE: Camera = { escala: 1.25, chao: 1250 };

// A rua deitada ou em pé tem menos largura à vista: máquinas e cenário se arrumam dentro dela.
export const meiaDa = (f: Formato, obra: Obra): number => (obra !== 'rua' ? f.meia : f.deitado ? 600 : 432);

// Só depende do instante da obra: o fim de uma cena e o começo da outra têm a mesma câmera.
export function cameraDa(f: Formato, obra: Obra, p: number): Camera {
  if (obra === 'rua' || !f.deitado) {
    const fixa = obra !== 'rua' ? EM_PE : f.deitado ? RUA : RUA_EM_PE;
    return { escala: fixa.escala * f.u, chao: fixa.chao * f.u };
  }
  const q = trecho(p, 2, 2.45);
  return { escala: entre(PERTO.escala, LONGE[obra].escala, q) * f.u, chao: entre(PERTO.chao, LONGE[obra].chao, q) * f.u };
}

export const naTela = (f: Formato, camera: Camera, x: number, y: number) => ({ x: f.largura / 2 + x * camera.escala, y: camera.chao + y * camera.escala });

// Na tela estreita, as máquinas encolhem e chegam mais perto para aparecerem inteiras.
const estreita = (meia: number): boolean => meia < 600;
export const vaga = (meia: number): number => (estreita(meia) ? meia - 80 : 505);
export const porteDoCaminhao = (meia: number): number => (estreita(meia) ? 0.6 : 1);
export const alcanceDaEscavadeira = (meia: number): number => (estreita(meia) ? 140 : 170);
