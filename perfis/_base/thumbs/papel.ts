import { quebrar } from './linhas.ts';
import { estenderPapel } from './pergaminho.ts';
import { alterarPixels, ALTURA, criarTela, desenharObra, escurecer, espelhar, LARGURA, maiusculas, medir, type Desenho, type Medida, type Pincel, type Quadro } from './pincel.ts';
import { gastar } from './ruido.ts';

export const TINTA = 'rgb(24,18,13)';
export const ESCURECER_O_VERMELHO = 0.64;
const GRAVURA = { x: 520, esquerda: 130, direita: 70, forca: 1.2 };
const TEXTO = { x: 62, largura: 540, topo: 90, base: 640, aperto: 0.66, vao: 16 };

const suavizar = (t: number): number => {
  const q = Math.min(1, Math.max(0, t));
  return q * q * (3 - 2 * q);
};

// Os tons de cinza da obra na caixa, com o contraste esticado de 0 a 1.
function lerTons(quadro: Quadro, inicio: number, largura: number): Float32Array {
  const obra = criarTela();
  desenharObra({ ...quadro, pincel: obra }, { x: inicio, largura });
  const pixels = obra.getImageData(inicio, 0, largura, ALTURA).data;
  const tons = Float32Array.from({ length: largura * ALTURA }, (_, i) => pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11);
  const ordem = tons.slice().sort();
  const preto = ordem[Math.floor(ordem.length * 0.02)];
  const branco = ordem[Math.floor(ordem.length * 0.86)];
  return tons.map((t) => Math.min(1, Math.max(0, (t - preto) / Math.max(1, branco - preto))));
}

// A gravura multiplicada no papel.
function gravar(quadro: Quadro): void {
  const largura = LARGURA - GRAVURA.x;
  const inicio = espelhar(quadro, GRAVURA.x, largura);
  const tons = lerTons(quadro, inicio, largura);
  alterarPixels(quadro.pincel, (p) => {
    for (let j = 0; j < tons.length; j++) {
      const [dx, y] = [j % largura, Math.floor(j / largura)];
      const longeDoTexto = quadro.direita ? largura - dx : dx;
      const forca = suavizar(longeDoTexto / GRAVURA.esquerda) * suavizar((largura - longeDoTexto) / GRAVURA.direita);
      const claro = 1 - Math.min(1, (1 - tons[j]) * GRAVURA.forca) * forca;
      const i = (y * LARGURA + inicio + dx) * 4;
      [20, 14, 10].forEach((tinta, k) => (p[i + k] = p[i + k] * claro + tinta * (1 - claro)));
    }
  });
}

// Tinta de tipografia: falhas na impressão.
function imprimir(pincel: Pincel, tela: Pincel): void {
  const gasto = gastar('tipografia', LARGURA, ALTURA, 3);
  alterarPixels(tela, (p) => {
    for (let i = 0; i < gasto.length; i++) p[i * 4 + 3] *= Math.min(1, Math.max(0, (gasto[i] - 0.2) * 9)) * 0.96;
  });
  pincel.drawImage(tela.canvas, 0, 0);
}

function compor(quadro: Quadro): void {
  const { params, fontes, cores } = quadro.dados;
  const linhas = quebrar(params.texto).map(maiusculas);
  const altura = (TEXTO.base - TEXTO.topo - 34 * (linhas.length - 1)) / linhas.length;
  const medidas: Medida[] = linhas.map((l) => medir(l, fontes.papel, TEXTO.largura / TEXTO.aperto, altura));
  const total = medidas.reduce((s, m) => s + m.subida + m.descida, TEXTO.vao * (linhas.length - 1));
  let y = TEXTO.topo + (TEXTO.base - TEXTO.topo - total) / 2;
  const tela = criarTela();
  medidas.forEach((m, i) => {
    tela.save();
    tela.translate(espelhar(quadro, TEXTO.x, m.largura * TEXTO.aperto), y + m.subida);
    tela.scale(TEXTO.aperto, 1);
    tela.font = m.fonte;
    // A última linha é a vermelha.
    tela.fillStyle = tela.strokeStyle = i === linhas.length - 1 ? escurecer(cores.carimbo, ESCURECER_O_VERMELHO) : TINTA;
    tela.lineWidth = 3;
    tela.strokeText(linhas[i], m.recuo, 0);
    tela.fillText(linhas[i], m.recuo, 0);
    tela.restore();
    y += m.subida + m.descida + TEXTO.vao;
  });
  imprimir(quadro.pincel, tela);
}

export const desenharPapel: Desenho = (quadro) => {
  estenderPapel(quadro);
  gravar(quadro);
  compor(quadro);
};
