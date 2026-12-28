// Dentro da letra a obra vira negativo: onde a obra é clara a letra escurece, e o contrário.
import { alterarPixels, criarTela, lerCor, type Pincel } from './pincel.ts';

function copiar(origem: Pincel, filtro: string): Uint8ClampedArray {
  const { width, height } = origem.canvas;
  const tela = criarTela(width, height);
  tela.filter = filtro;
  tela.drawImage(origem.canvas, 0, 0);
  return tela.getImageData(0, 0, width, height).data;
}

const luzDe = (p: Uint8ClampedArray, i: number): number => p[i] * 0.3 + p[i + 1] * 0.59 + p[i + 2] * 0.11;
const limitar = (v: number): number => Math.min(1, Math.max(0, v));

export type Mascaras = { letra: Pincel; contorno: Pincel };

// Passa de 40 linhas: as camadas são lidas juntas no mesmo laço de pixels.
export function negativar(pincel: Pincel, { letra, contorno }: Mascaras, claro: string, escuro: string, colorido: boolean): void {
  const [c, e] = [lerCor(claro), lerCor(escuro)];
  const borrada = copiar(pincel, 'blur(11px)');
  const suave = copiar(pincel, 'blur(1.2px)');
  const M = copiar(letra, 'none');
  const halo = copiar(letra, 'blur(16px)');
  const traco = copiar(contorno, 'none');
  alterarPixels(pincel, (p) => {
    for (let i = 0; i < p.length; i += 4) {
      const local = luzDe(borrada, i);
      // 1 onde a obra é clara: ali a letra fica escura.
      const inverte = colorido ? 0 : limitar((local - 78) / 10 + 0.5);
      const detalhe = (luzDe(p, i) - local) / 255;
      const m = M[i + 3] / 255;
      const aura = halo[i + 3] / 255;
      const fio = limitar(traco[i + 3] / 255 - m) * inverte;
      const cinza = 255 - (suave[i] + suave[i + 1] + suave[i + 2]) / 3;
      for (let k = 0; k < 3; k++) {
        const negativo = colorido
          ? (cinza + (255 - suave[i + k] - cinza) * 1.25) * 1.12 + 26
          : c[k] * (1 - limitar(detalhe) * 1.1) * (1 - inverte) + (e[k] + limitar(-detalhe) * (170 - k * 25)) * inverte;
        const sombreado = p[i + k] * (1 - aura * 0.45 * (1 - inverte));
        const fundo = sombreado * (1 - aura * 0.38 * inverte) + c[k] * aura * 0.38 * inverte;
        const misturado = fundo * (1 - m) + Math.min(255, Math.max(0, negativo)) * m;
        p[i + k] = misturado * (1 - fio) + c[k] * fio;
      }
    }
  });
}
