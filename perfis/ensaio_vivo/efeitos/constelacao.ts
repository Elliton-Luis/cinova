// A obra escurece como céu, e linhas ligam estrelas postas nos cantos das figuras.
import { sorteio, suave } from './base/ruido.ts';
import { esticar, lerPixels, novaTela } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

const ESTRELAS = 110;
const DISTANCIA_ENTRE_ELAS = 0.026; // fração da largura
const LIGACAO_MAXIMA = 0.095;
const LARGURA_DA_PROCURA = 480;

type Ponto = { x: number; y: number };

// Cantos fortes (Harris): é onde o olho vê a forma de uma figura.
function medirCantos(cinza: Float32Array, w: number, h: number): { x: number; y: number; forca: number }[] {
  const forcas = [];
  for (let y = 6; y < h - 6; y += 2) {
    for (let x = 6; x < w - 6; x += 2) {
      let [xx, yy, xy] = [0, 0, 0];
      for (let j = -2; j <= 2; j++) {
        for (let i = -2; i <= 2; i++) {
          const k = (y + j) * w + x + i;
          const [dx, dy] = [cinza[k + 1] - cinza[k - 1], cinza[k + w] - cinza[k - w]];
          [xx, yy, xy] = [xx + dx * dx, yy + dy * dy, xy + dx * dy];
        }
      }
      forcas.push({ x: x / w, y: y / h, forca: (xx + yy - Math.hypot(xx - yy, 2 * xy)) / 2 });
    }
  }
  return forcas;
}

function acharEstrelas(imagem: HTMLImageElement, largura: number, altura: number): Ponto[] {
  const [w, h] = [LARGURA_DA_PROCURA, Math.round((LARGURA_DA_PROCURA * altura) / largura)];
  const pixels = lerPixels(esticar(imagem, w, h, 'blur(1px)'));
  const cinza = Float32Array.from({ length: w * h }, (_, i) => pixels[i * 4] * 0.3 + pixels[i * 4 + 1] * 0.59 + pixels[i * 4 + 2] * 0.11);
  const escolhidos: Ponto[] = [];
  for (const c of medirCantos(cinza, w, h).sort((a, b) => b.forca - a.forca)) {
    if (escolhidos.length >= ESTRELAS) break;
    const [x, y] = [c.x * largura, c.y * altura];
    if (escolhidos.every((p) => Math.hypot(p.x - x, p.y - y) > largura * DISTANCIA_ENTRE_ELAS)) escolhidos.push({ x, y });
  }
  return escolhidos;
}

// Cada estrela se liga às 2 vizinhas mais perto; as linhas nascem do alto para fora.
function ligar(pontos: Ponto[], largura: number): [Ponto, Ponto][] {
  const chaves = new Set<string>();
  pontos.forEach((p, i) => {
    pontos
      .map((q, j) => ({ j, d: Math.hypot(p.x - q.x, p.y - q.y) }))
      .filter((v) => v.j !== i && v.d < largura * LIGACAO_MAXIMA)
      .sort((a, b) => a.d - b.d)
      .slice(0, 2)
      .forEach((v) => chaves.add(i < v.j ? `${i},${v.j}` : `${v.j},${i}`));
  });
  const linhas = [...chaves].map((c) => c.split(',').map((n) => pontos[Number(n)]) as [Ponto, Ponto]);
  return linhas.sort((a, b) => Math.hypot(a[0].x - largura * 0.6, a[0].y) - Math.hypot(b[0].x - largura * 0.6, b[0].y));
}

// A obra em azul escuro, ainda reconhecível, com estrelas miúdas.
function pintarCeu(obra: HTMLCanvasElement): HTMLCanvasElement {
  const ceu = novaTela(obra.width, obra.height);
  const dados = ceu.createImageData(obra.width, obra.height);
  const origem = lerPixels(obra);
  for (let i = 0; i < origem.length; i += 4) {
    dados.data.set([14 + origem[i] * 0.22, 22 + origem[i + 1] * 0.28, 42 + origem[i + 2] * 0.4, 255], i);
  }
  ceu.putImageData(dados, 0, 0);
  const sortear = sorteio(101);
  ceu.fillStyle = '#cfd8ee';
  for (let k = 0; k < 700; k++) {
    ceu.globalAlpha = 0.2 + sortear() * 0.6;
    ceu.fillRect(sortear() * obra.width, sortear() * obra.height, 2, 2);
  }
  return ceu.canvas;
}

function riscarLinhas(contexto: CanvasRenderingContext2D, linhas: [Ponto, Ponto][], s: number): void {
  contexto.strokeStyle = 'rgba(215,200,160,0.65)';
  contexto.lineWidth = 2;
  linhas.forEach(([a, b], k) => {
    const parte = suave(1.9 + (2.2 * k) / linhas.length, 2.4 + (2.2 * k) / linhas.length, s);
    if (parte <= 0) return;
    contexto.beginPath();
    contexto.moveTo(a.x, a.y);
    contexto.lineTo(a.x + (b.x - a.x) * parte, a.y + (b.y - a.y) * parte);
    contexto.stroke();
  });
}

function acenderEstrelas(contexto: CanvasRenderingContext2D, pontos: Ponto[], largura: number, s: number): void {
  contexto.fillStyle = '#fff4d8';
  pontos.forEach((p, k) => {
    const atraso = (Math.hypot(p.x - largura * 0.6, p.y) / largura) * 1.1;
    const forca = suave(0.8 + atraso, 1.3 + atraso, s) * (0.8 + 0.2 * Math.sin(s * 5 + k));
    if (forca <= 0) return;
    contexto.globalAlpha = forca;
    contexto.beginPath();
    contexto.arc(p.x, p.y, (2.5 + (k % 5) * 0.8) * (0.5 + 0.5 * forca), 0, Math.PI * 2);
    contexto.fill();
  });
}

export const constelacao: Efeito = {
  nome: 'constelacao',
  diz: 'Ligar os pontos.',
  frase: 'Olhe de longe: cada ambição sua desenha uma figura.',
  pede: [],
  exemplo: 'efeito=constelacao',
  segundos_minimos: 4,
  segundos_ideais: 4.8,
  som: { nome: 'sino_fechamento', volume: 0.25 },
  montar({ canvas, largura, altura, imagem }) {
    const contexto = canvas.getContext('2d')!;
    const obra = esticar(imagem, largura, altura);
    const ceu = pintarCeu(obra);
    const pontos = acharEstrelas(imagem, obra.width, obra.height);
    const linhas = ligar(pontos, obra.width);
    return ({ s }) => {
      contexto.globalAlpha = 1;
      contexto.shadowBlur = 0;
      contexto.drawImage(obra, 0, 0);
      contexto.globalAlpha = suave(0.5, 1.9, s);
      contexto.drawImage(ceu, 0, 0);
      contexto.globalAlpha = 1;
      contexto.shadowColor = '#bcd2ff';
      contexto.shadowBlur = 14;
      riscarLinhas(contexto, linhas, s);
      acenderEstrelas(contexto, pontos, obra.width, s);
    };
  },
};
