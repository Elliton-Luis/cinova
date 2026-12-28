// O papel antigo, com manchas de xícara e vinheta.
import { alterarPixels, ALTURA, LARGURA, type Pincel, type Quadro } from './pincel.ts';
import { gastar } from './ruido.ts';

const MANCHAS = [[90, 70, 120], [150, 660, 95]];
const BORDA = 30;
const COR_DA_MANCHA = [0.55, 0.8, 1];

function manchar(pincel: Pincel, direita: boolean): void {
  const ondulacao = gastar('manchas', LARGURA, ALTURA, 40);
  alterarPixels(pincel, (p) => {
    for (let i = 0; i < ondulacao.length; i++) {
      const [x, y] = [i % LARGURA, Math.floor(i / LARGURA)];
      let mancha = 0;
      for (const [cx, cy, raio] of MANCHAS) {
        const d = Math.hypot(x - (direita ? LARGURA - cx : cx), y - cy) + ondulacao[i] * 14;
        mancha += Math.exp(-(((d - raio) / 5) ** 2)) * 0.34 + (d < raio ? 0.05 : 0);
      }
      const vinheta = Math.min(1, Math.max(0.5, 1 - Math.hypot((x - 640) / 900, (y - 360) / 520) ** 4 * 0.5));
      for (let k = 0; k < 3; k++) p[i * 4 + k] = Math.min(255, p[i * 4 + k] * 1.06 * (1 - mancha * COR_DA_MANCHA[k])) * vinheta;
    }
  });
}

export function estenderPapel(quadro: Quadro): void {
  const { pincel, papel } = quadro;
  pincel.drawImage(papel, BORDA, BORDA, papel.naturalWidth - 2 * BORDA, papel.naturalHeight - 2 * BORDA, 0, 0, LARGURA, ALTURA);
  manchar(pincel, quadro.direita);
}
