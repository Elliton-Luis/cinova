// Ruído com semente fixa: o mesmo thumbs.txt gera sempre a mesma imagem.
import { random } from 'remotion';

export function criarSorteio(semente: string): () => number {
  let estado = Math.floor(random(semente) * 2 ** 32);
  return () => {
    estado = (estado + 0x6d2b79f5) | 0;
    let t = Math.imul(estado ^ (estado >>> 15), 1 | estado);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Manchas de tamanho `celula` em pixels, de 0 a 1.
function manchar(sorteio: () => number, largura: number, altura: number, celula: number): Float32Array {
  const colunas = Math.floor(largura / celula) + 2;
  const linhas = Math.floor(altura / celula) + 2;
  const grade = Float32Array.from({ length: colunas * linhas }, sorteio);
  const saida = new Float32Array(largura * altura);
  for (let y = 0; y < altura; y++) {
    const gy = y / celula;
    const j = Math.floor(gy);
    const fy = gy - j;
    for (let x = 0; x < largura; x++) {
      const gx = x / celula;
      const i = Math.floor(gx);
      const fx = gx - i;
      const a = grade[j * colunas + i] * (1 - fx) + grade[j * colunas + i + 1] * fx;
      const b = grade[(j + 1) * colunas + i] * (1 - fx) + grade[(j + 1) * colunas + i + 1] * fx;
      saida[y * largura + x] = a * (1 - fy) + b * fy;
    }
  }
  return saida;
}

// Textura de tinta gasta: manchas finas, manchas largas e grão.
export function gastar(semente: string, largura: number, altura: number, celula = 5): Float32Array {
  const sorteio = criarSorteio(semente);
  const finas = manchar(sorteio, largura, altura, celula);
  const largas = manchar(sorteio, largura, altura, 40);
  return finas.map((v, i) => v * 0.6 + largas[i] * 0.4 + sorteio() * 0.12);
}
