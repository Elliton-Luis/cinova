import { partir, type Caco, type Ponto } from './cacos.ts';
import { alterarPixels, ALTURA, comSombra, criarTela, escrever, espelhar, fundoComObra, LARGURA, maiusculas, MARGEM, medir, type Desenho, type Medida, type Pincel, type Quadro } from './pincel.ts';
import { criarSorteio, gastar } from './ruido.ts';

const LARGURA_DA_PALAVRA = 820;
const ALTURA_DA_PALAVRA = 310;
const VAO = 34;
const AREA_POR_CACO = 950;
const FORCA = 0.55;
const INICIO_DA_QUEDA = 0.1; // fração da segunda metade que ainda não cai
const DETRITOS = 100;
const FOLGA = 30;

type Palavra = { texto: string; medida: Medida; x: number; base: number };
type Pedaco = Caco & { queda: number };

function tracar(pincel: Pincel, contorno: Ponto[]): void {
  contorno.forEach((p, i) => (i ? pincel.lineTo(p.x, p.y) : pincel.moveTo(p.x, p.y)));
  pincel.closePath();
}

// A metade direita em cacos; a queda é 0 perto da metade e cresce até o fim da palavra.
function partirMetade({ x, base, medida }: Palavra, sorteio: () => number): Pedaco[] {
  const topo = base - medida.subida;
  const altura = medida.subida + medida.descida;
  const [meio, fim] = [x + medida.largura / 2, x + medida.largura + FOLGA];
  const quantos = Math.max(12, Math.round((medida.largura * altura) / 2 / AREA_POR_CACO));
  const pontos = Array.from({ length: quantos }, () => ({ x: meio + sorteio() * (fim - meio), y: topo + sorteio() * altura }));
  return partir(pontos, meio, topo - FOLGA, fim, topo + altura + FOLGA).map((caco) => {
    const u = (caco.centro.x - meio) / (fim - meio) + 0.45 * ((caco.centro.y - topo) / altura - 0.5) + sorteio() * 0.2 - 0.1;
    const passo = Math.min(1, Math.max(0, (u - INICIO_DA_QUEDA) / (1 - INICIO_DA_QUEDA)));
    return { ...caco, queda: passo ** 1.7 * FORCA };
  });
}

function soltar(tela: Pincel, palavra: HTMLCanvasElement, { centro, contorno, queda }: Pedaco, sorteio: () => number): void {
  tela.save();
  tela.translate(centro.x + queda * sorteio() * 110, centro.y + queda * (30 + sorteio() * 270));
  tela.rotate(queda * (sorteio() - 0.5) * 3);
  const escala = 0.965 - queda * sorteio() * 0.5;
  tela.scale(escala, escala);
  tela.translate(-centro.x, -centro.y);
  tela.beginPath();
  tracar(tela, contorno);
  tela.clip();
  tela.drawImage(palavra, 0, 0);
  tela.restore();
}

// A metade esquerda sai num traço só, sem emenda, junto com os cacos que não caíram.
function quebrarPalavra(palavra: HTMLCanvasElement, posta: Palavra): Pincel {
  const sorteio = criarSorteio('desmorona');
  const { x, base, medida } = posta;
  const topo = base - medida.subida;
  const pedacos = partirMetade(posta, sorteio);
  const tela = criarTela();
  tela.save();
  tela.beginPath();
  tela.rect(x - FOLGA, topo - FOLGA, medida.largura / 2 + FOLGA, medida.subida + medida.descida + 2 * FOLGA);
  for (const p of pedacos) if (!p.queda) tracar(tela, p.contorno);
  tela.clip();
  tela.drawImage(palavra, 0, 0);
  tela.restore();
  for (const p of pedacos) if (p.queda) soltar(tela, palavra, p, sorteio);
  return tela;
}

function espalharDetritos(tela: Pincel, { x, base, medida }: Palavra, cor: string): void {
  const sorteio = criarSorteio('detritos');
  tela.fillStyle = cor;
  for (let i = 0; i < DETRITOS; i++) {
    const u = Math.sqrt(sorteio());
    const px = x + medida.largura * (0.55 + 0.45 * u) + (sorteio() - 0.5) * 70;
    const py = base - medida.subida * 0.4 + (sorteio() - 0.3) * 260 * u;
    const raio = 1.5 + sorteio() * 3;
    tela.globalAlpha = 0.4 + sorteio() * 0.55;
    tela.beginPath();
    for (let lado = 0; lado < 3; lado++) tela.lineTo(px + raio * Math.cos(lado * 2.1 + i), py + raio * Math.sin(lado * 2.1 + i));
    tela.fill();
  }
  tela.globalAlpha = 1;
}

// Grão de papel na letra.
function texturizar(tela: Pincel): void {
  const gasto = gastar('papel-da-letra', LARGURA, ALTURA);
  alterarPixels(tela, (p) => {
    for (let i = 0; i < gasto.length; i++) {
      const tom = Math.min(1.05, 0.86 + gasto[i] * 0.22);
      for (let k = 0; k < 3; k++) p[i * 4 + k] *= tom;
    }
  });
}

function posicionar(quadro: Quadro): { palavra: Palavra; chapeu?: Palavra } {
  const { params, fontes } = quadro.dados;
  const texto = maiusculas(params.texto.replaceAll(' / ', ' '));
  const acima = maiusculas(params.chapeu ?? '');
  const medida = medir(texto, fontes.forte, LARGURA_DA_PALAVRA, ALTURA_DA_PALAVRA);
  const menor = acima ? medir(acima, fontes.forte, 560, 110) : undefined;
  const alturaDoChapeu = menor ? menor.subida + menor.descida + VAO : 0;
  const topo = (ALTURA - alturaDoChapeu - medida.subida - medida.descida) / 2;
  const x = espelhar(quadro, MARGEM, medida.largura);
  return {
    palavra: { texto, medida, x, base: topo + alturaDoChapeu + medida.subida },
    chapeu: menor && { texto: acima, medida: menor, x: espelhar(quadro, MARGEM, menor.largura), base: topo + menor.subida },
  };
}

export const desenharDesmorona: Desenho = (quadro) => {
  fundoComObra(quadro);
  const { pincel, dados: { cores } } = quadro;
  const { palavra, chapeu } = posicionar(quadro);
  const cor = chapeu ? cores.claro : cores.forte;
  if (chapeu) comSombra(pincel, () => escrever(pincel, chapeu.texto, chapeu.medida, chapeu.x, chapeu.base, cores.forte));
  const letras = criarTela();
  escrever(letras, palavra.texto, palavra.medida, palavra.x, palavra.base, cor);
  const quebrada = quebrarPalavra(letras.canvas, palavra);
  espalharDetritos(quebrada, palavra, cor);
  texturizar(quebrada);
  comSombra(pincel, () => pincel.drawImage(quebrada.canvas, 0, 0), 20, 5);
};
