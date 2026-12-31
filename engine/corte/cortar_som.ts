import { AMOSTRAS_POR_QUADRO, TAXA_DO_SOM, type Trecho } from './tipos.ts';

// 10 ms de entrada e saída em cada emenda evitam o estalo.
const AMOSTRAS_DA_EMENDA = TAXA_DO_SOM / 100;

type Emenda = { entra: boolean; sai: boolean };

function suavizar(parte: Float32Array, canais: number, { entra, sai }: Emenda): void {
  const total = parte.length / canais;
  const rampa = Math.min(AMOSTRAS_DA_EMENDA, total);
  for (let i = 0; i < rampa; i++) {
    const ganho = i / rampa;
    for (let canal = 0; canal < canais; canal++) {
      if (entra) parte[i * canais + canal]! *= ganho;
      if (sai) parte[(total - 1 - i) * canais + canal]! *= ganho;
    }
  }
}

// `amostras[0]` é o começo de `primeiro_quadro`. Onde o som acaba antes, fica silêncio.
export function cortarSom(
  amostras: Float32Array,
  canais: number,
  trechos: Trecho[],
  primeiro_quadro: number,
): Float32Array {
  const porQuadro = AMOSTRAS_POR_QUADRO * canais;
  const quadros = trechos.reduce((soma, t) => soma + t.ate - t.de, 0);
  const cortado = new Float32Array(quadros * porQuadro);
  let posicao = 0;
  trechos.forEach(({ de, ate }, i) => {
    const parte = cortado.subarray(posicao, posicao + (ate - de) * porQuadro);
    parte.set(amostras.subarray((de - primeiro_quadro) * porQuadro, (ate - primeiro_quadro) * porQuadro));
    suavizar(parte, canais, { entra: i > 0, sai: i < trechos.length - 1 });
    posicao += parte.length;
  });
  return cortado;
}
