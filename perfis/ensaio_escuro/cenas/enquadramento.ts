// Onde a imagem fica para cobrir a caixa num ponto e num zoom, sem deixar borda vazia.
export type Ponto = { x: number; y: number };

const limitar = (valor: number, minimo: number, maximo: number): number => Math.min(maximo, Math.max(minimo, valor));

const lerNumero = (texto: string, padrao: number): number => {
  const numero = texto.trim() === '' ? NaN : Number(texto);
  return Number.isFinite(numero) ? numero : padrao;
};

export function lerFoco(valor: string): Ponto {
  const [x = '', y = ''] = valor.split(',');
  return { x: limitar(lerNumero(x, 0.5), 0, 1), y: limitar(lerNumero(y, 0.5), 0, 1) };
}

export const lerZoom = (valor: string): number => limitar(lerNumero(valor, 1), 1, 3);

export function enquadrar(proporcao: number, largura: number, altura: number, foco: Ponto, zoom: number) {
  const alturaDaImagem = Math.max(largura / proporcao, altura) * zoom;
  const larguraDaImagem = alturaDaImagem * proporcao;
  return {
    width: larguraDaImagem,
    height: alturaDaImagem,
    left: limitar(largura / 2 - foco.x * larguraDaImagem, largura - larguraDaImagem, 0),
    top: limitar(altura / 2 - foco.y * alturaDaImagem, altura - alturaDaImagem, 0),
  };
}
