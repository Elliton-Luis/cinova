import { escreverLinhas, quebrar } from './linhas.ts';
import { alterarPixels, comSombra, criarTela, espelhar, fundoComObra, maiusculas, medir, type Desenho, type Pincel, type Quadro } from './pincel.ts';
import { gastar } from './ruido.ts';

const CENTRO = { x: 890, y: 556 };
const LARGURA_MAXIMA = 640;
const LETRA_MAXIMA = 170;
const GRAUS = -10;

function emoldurar(tela: Pincel, largura: number, altura: number): void {
  const borda = Math.max(8, Math.round(altura * 0.055));
  tela.lineWidth = borda;
  tela.beginPath();
  tela.roundRect(borda, borda, largura - 2 * borda, altura - 2 * borda, borda * 2);
  tela.stroke();
  tela.lineWidth = Math.max(3, borda / 3);
  tela.beginPath();
  tela.roundRect(borda * 2.4, borda * 2.4, largura - borda * 4.8, altura - borda * 4.8, borda);
  tela.stroke();
}

// O carimbo em tinta falhada, numa tela própria.
function fazerCarimbo(quadro: Quadro): Pincel {
  const { params, fontes, cores } = quadro.dados;
  const texto = maiusculas(params.carimbo);
  const medida = medir(texto, fontes.forte, LARGURA_MAXIMA * 0.86, LETRA_MAXIMA);
  const largura = Math.ceil(medida.largura / 0.86);
  const altura = Math.ceil((medida.subida + medida.descida) * 1.52);
  const tela = criarTela(largura, altura);
  tela.strokeStyle = tela.fillStyle = cores.carimbo;
  emoldurar(tela, largura, altura);
  tela.font = medida.fonte;
  tela.lineWidth = medida.subida * 0.025;
  const x = (largura - medida.largura) / 2 + medida.recuo;
  const base = (altura + medida.subida - medida.descida) / 2;
  tela.strokeText(texto, x, base);
  tela.fillText(texto, x, base);
  const gasto = gastar('carimbo', largura, altura);
  alterarPixels(tela, (p) => {
    for (let i = 0; i < gasto.length; i++) p[i * 4 + 3] *= Math.min(1, Math.max(0.12, (gasto[i] - 0.2) * 8));
  });
  return tela;
}

export const desenharCarimbo: Desenho = (quadro) => {
  fundoComObra(quadro);
  const { params, cores } = quadro.dados;
  const textos = quebrar(params.texto);
  escreverLinhas(quadro, textos.map((texto, i) => ({
    texto,
    tamanho: i === textos.length - 1 ? 300 : 240,
    cor: textos.length > 1 && i === textos.length - 1 ? cores.forte : cores.claro,
  })));
  const { canvas } = fazerCarimbo(quadro);
  const { pincel } = quadro;
  const bater = () => pincel.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
  pincel.save();
  pincel.translate(espelhar(quadro, CENTRO.x, 0), CENTRO.y);
  pincel.rotate((GRAUS * Math.PI) / 180);
  // Duas sombras: o halo escuro separa o carimbo da letra por baixo.
  comSombra(pincel, bater, 34, 3, 'rgba(0,0,0,1)');
  comSombra(pincel, bater, 14, 2);
  pincel.restore();
};
