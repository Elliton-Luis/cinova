// As operações de canvas que os estilos usam.
import type { DadosDaThumb } from '../../../engine/thumbs/tipos.ts';
import { enquadrar, lerFoco, lerZoom } from '../enquadramento.ts';
import { criarSorteio } from './ruido.ts';

export const LARGURA = 1280;
export const ALTURA = 720;
export const MARGEM = 58;
const CONTRASTE_DA_OBRA = 1.1;
const GRAO = 6;

export type Pincel = CanvasRenderingContext2D;
export type Caixa = { x: number; largura: number };
export type Quadro = {
  pincel: Pincel;
  obra: HTMLImageElement;
  papel: HTMLImageElement;
  dados: DadosDaThumb;
  direita: boolean; // lado=direita: obra à esquerda, texto à direita
};
export type Desenho = (quadro: Quadro) => void;

export function criarTela(largura = LARGURA, altura = ALTURA): Pincel {
  const tela = document.createElement('canvas');
  tela.width = largura;
  tela.height = altura;
  return tela.getContext('2d', { willReadFrequently: true })!;
}

export const maiusculas = (texto: string): string => texto.toLocaleUpperCase('pt-BR');

export function lerCor(cor: string): [number, number, number] {
  const pincel = criarTela(1, 1);
  pincel.fillStyle = cor;
  pincel.fillRect(0, 0, 1, 1);
  const [r, g, b] = pincel.getImageData(0, 0, 1, 1).data;
  return [r, g, b];
}

export function escurecer(cor: string, fator: number): string {
  const [r, g, b] = lerCor(cor).map((c) => Math.round(c * fator));
  return `rgb(${r},${g},${b})`;
}

// Do lado do texto: com lado=direita a posição é espelhada.
export const espelhar = (quadro: Pick<Quadro, 'direita'>, x: number, largura: number): number =>
  quadro.direita ? LARGURA - x - largura : x;

export function desenharObra({ pincel, obra, dados }: Quadro, caixa: Caixa): void {
  const { params } = dados;
  const luz = Math.min(2, Math.max(0.5, Number(params.luz) || 1));
  const posicao = enquadrar(obra.naturalWidth / obra.naturalHeight, caixa.largura, ALTURA, lerFoco(params.foco ?? ''), lerZoom(params.zoom ?? ''));
  pincel.save();
  pincel.beginPath();
  pincel.rect(caixa.x, 0, caixa.largura, ALTURA);
  pincel.clip();
  pincel.filter = `brightness(${luz}) contrast(${CONTRASTE_DA_OBRA})`;
  pincel.drawImage(obra, caixa.x + posicao.left, posicao.top, posicao.width, posicao.height);
  pincel.restore();
}

// Cobre com a cor tudo até `cheio` e some suavemente até `vazio`. Vale nos dois sentidos.
export function degradar(pincel: Pincel, cor: string, cheio: number, vazio: number): void {
  const gradiente = pincel.createLinearGradient(cheio, 0, vazio, 0);
  const rgb = lerCor(cor).join(',');
  for (let i = 0; i <= 10; i++) {
    const t = i / 10;
    gradiente.addColorStop(t, `rgba(${rgb},${1 - t * t * (3 - 2 * t)})`);
  }
  pincel.fillStyle = gradiente;
  pincel.fillRect(0, 0, LARGURA, ALTURA);
}

// A obra do lado oposto ao texto, sumindo no fundo escuro.
export function fundoComObra(quadro: Quadro, inicio = 420, fim = 800): void {
  const { pincel, dados } = quadro;
  pincel.fillStyle = dados.cores.escuro;
  pincel.fillRect(0, 0, LARGURA, ALTURA);
  const largura = LARGURA - inicio;
  desenharObra(quadro, { x: espelhar(quadro, inicio, largura), largura });
  degradar(pincel, dados.cores.escuro, espelhar(quadro, inicio, 0), espelhar(quadro, fim, 0));
}

export type Medida = { fonte: string; tamanho: number; largura: number; subida: number; descida: number; recuo: number };

// A maior letra, até `tamanhoMaximo`, que cabe na largura e na altura.
export function medir(texto: string, familia: string, largura: number, altura: number, tamanhoMaximo = 600, peso = '400'): Medida {
  const pincel = criarTela(1, 1);
  const escrever = (tamanho: number): Medida => {
    pincel.font = `${peso} ${tamanho}px ${familia}`;
    const m = pincel.measureText(texto);
    return {
      fonte: pincel.font,
      tamanho,
      largura: m.actualBoundingBoxLeft + m.actualBoundingBoxRight,
      subida: m.actualBoundingBoxAscent,
      descida: m.actualBoundingBoxDescent,
      recuo: m.actualBoundingBoxLeft,
    };
  };
  const base = escrever(100);
  const escala = Math.min(tamanhoMaximo / 100, largura / base.largura, altura / (base.subida + base.descida));
  return escrever(Math.floor(100 * escala));
}

export function escrever(pincel: Pincel, texto: string, medida: Medida, x: number, base: number, cor: string): void {
  pincel.font = medida.fonte;
  pincel.fillStyle = cor;
  pincel.fillText(texto, x + medida.recuo, base);
}

export function comSombra(pincel: Pincel, desenhar: () => void, borrao = 22, descida = 4, cor = 'rgba(0,0,0,.95)'): void {
  pincel.save();
  pincel.shadowColor = cor;
  pincel.shadowBlur = borrao;
  pincel.shadowOffsetY = descida;
  desenhar();
  pincel.restore();
}

export function alterarPixels(pincel: Pincel, mudar: (pixels: Uint8ClampedArray) => void): void {
  const { width, height } = pincel.canvas;
  const imagem = pincel.getImageData(0, 0, width, height);
  mudar(imagem.data);
  pincel.putImageData(imagem, 0, 0);
}

export function granular(pincel: Pincel): void {
  const sorteio = criarSorteio('grao-da-thumb');
  alterarPixels(pincel, (p) => {
    for (let i = 0; i < p.length; i += 4) {
      const grao = (sorteio() + sorteio() - 1) * GRAO;
      p[i] += grao;
      p[i + 1] += grao;
      p[i + 2] += grao;
    }
  });
}
