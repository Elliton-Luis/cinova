// Canvas 2D de apoio: imagem no tamanho da pintura, pixels e caixa da figura.
export function novaTela(largura: number, altura: number): CanvasRenderingContext2D {
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(largura);
  canvas.height = Math.round(altura);
  const contexto = canvas.getContext('2d', { willReadFrequently: true });
  if (!contexto) throw new Error('Sem canvas 2D neste navegador.');
  return contexto;
}

export function esticar(imagem: CanvasImageSource, largura: number, altura: number, filtro = 'none'): HTMLCanvasElement {
  const contexto = novaTela(largura, altura);
  contexto.filter = filtro;
  contexto.drawImage(imagem, 0, 0, contexto.canvas.width, contexto.canvas.height);
  return contexto.canvas;
}

export const lerPixels = (canvas: HTMLCanvasElement): Uint8ClampedArray =>
  canvas.getContext('2d')!.getImageData(0, 0, canvas.width, canvas.height).data;

export function caixaDaFigura(canvas: HTMLCanvasElement) {
  const pixels = lerPixels(canvas);
  let [x0, y0, x1, y1] = [canvas.width, canvas.height, 0, 0];
  for (let i = 3; i < pixels.length; i += 4) {
    if (pixels[i] < 128) continue;
    const p = (i - 3) / 4;
    const [x, y] = [p % canvas.width, Math.floor(p / canvas.width)];
    [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  }
  return { x: x0, y: y0, largura: Math.max(1, x1 - x0 + 1), altura: Math.max(1, y1 - y0 + 1) };
}
