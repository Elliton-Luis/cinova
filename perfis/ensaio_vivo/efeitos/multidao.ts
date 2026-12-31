// A figura se repete em fileiras até encher a tela, com névoa na distância.
import { suave } from './base/ruido.ts';
import { caixaDaFigura, esticar, novaTela } from './base/tela2d.ts';
import type { Efeito } from './tipos.ts';

// Da fileira do fundo para a da frente: quantas figuras, tamanho, subida do pé e névoa.
const FILEIRAS = [
  { quantas: 9, escala: 0.467, sobe: 0.35, nevoa: 0.42 },
  { quantas: 8, escala: 0.611, sobe: 0.26, nevoa: 0.28 },
  { quantas: 7, escala: 0.8, sobe: 0.13, nevoa: 0.13 },
  { quantas: 5, escala: 1, sobe: 0, nevoa: 0 },
];
const COR_DA_NEVOA = 'rgb(160,168,178)';
const ALTURA_DA_FRENTE = 0.65; // da parte visível
const PE_DA_FRENTE = 1.12; // abaixo da borda: os pés da frente saem da tela
const BASE_NA_NEVOA = 0.3; // da altura das figuras de trás
const LARGURA_DA_FRENTE = 0.4; // da largura visível
const VAO_ENTRE_FIGURAS = 1.12; // da largura da figura, de centro a centro

type Caixa = { x: number; y: number; largura: number; altura: number };

// Figura com a névoa da distância. Atrás, a base some: não sobra pé solto nem ponta do recorte.
function enevoar(figura: HTMLCanvasElement, caixa: Caixa, escala: number, nevoa: number): HTMLCanvasElement {
  const contexto = novaTela(caixa.largura * escala, caixa.altura * escala);
  const { width, height } = contexto.canvas;
  contexto.drawImage(figura, caixa.x, caixa.y, caixa.largura, caixa.altura, 0, 0, width, height);
  contexto.globalCompositeOperation = 'source-atop';
  contexto.globalAlpha = nevoa;
  contexto.fillStyle = COR_DA_NEVOA;
  contexto.fillRect(0, 0, width, height);
  if (nevoa > 0) {
    const alto = height * BASE_NA_NEVOA;
    const base = contexto.createLinearGradient(0, height - alto, 0, height);
    base.addColorStop(0, 'rgba(0,0,0,0)');
    base.addColorStop(0.85, 'rgba(0,0,0,1)');
    contexto.globalCompositeOperation = 'destination-out';
    contexto.globalAlpha = 1;
    contexto.fillStyle = base;
    contexto.fillRect(0, height - alto, width, alto);
  }
  return contexto.canvas;
}

// A cor do fundo na linha dos pés de uma fileira, para a névoa que a cobre.
function corDoFundo(atras: HTMLCanvasElement, y: number): string {
  const altura = Math.max(0, Math.min(atras.height - 1, Math.round(y)));
  const linha = atras.getContext('2d')!.getImageData(0, altura, atras.width, 1).data;
  return [0, 1, 2].map((c) => Math.round(linha.reduce((soma, v, i) => (i % 4 === c ? soma + v : soma), 0) / atras.width)).join(',');
}

function cobrirBase(contexto: CanvasRenderingContext2D, cor: string, pe: number, alto: number, forca: number): void {
  const nevoa = contexto.createLinearGradient(0, pe - alto, 0, pe + alto * 0.5);
  nevoa.addColorStop(0, `rgba(${cor},0)`);
  nevoa.addColorStop(0.66, `rgba(${cor},0.6)`);
  nevoa.addColorStop(1, `rgba(${cor},0)`);
  contexto.globalAlpha = forca;
  contexto.fillStyle = nevoa;
  contexto.fillRect(0, pe - alto, contexto.canvas.width, alto * 1.5);
}

// A figura da frente mantém o lugar dela na largura; o tamanho e o pé saem da tela visível.
function listarFileiras(caixa: Caixa, largura: number, altura: number, proporcao: number) {
  const [vista, visivel] = [Math.min(largura, altura * proporcao), Math.min(altura, largura / proporcao)];
  // Em tela em pé a figura também cede na largura: senão uma só enche o quadro.
  const tamanho = Math.min((ALTURA_DA_FRENTE * visivel) / caixa.altura, (LARGURA_DA_FRENTE * vista) / caixa.largura);
  const meio = caixa.x + caixa.largura / 2;
  const pe = (altura - visivel) / 2 + PE_DA_FRENTE * visivel;
  return FILEIRAS.map(({ quantas, escala, sobe, nevoa }, fileira) => ({
    escala: escala * tamanho,
    nevoa,
    pe: pe - sobe * visivel,
    lugares: Array.from({ length: quantas }, (_, j) => {
      const afastada = j - Math.floor(quantas / 2);
      const primeira = fileira === FILEIRAS.length - 1 && afastada === 0;
      return {
        // Figura larga afasta as vizinhas: coladas, elas virariam uma mancha só.
        x: meio + afastada * Math.max(vista * (0.115 + 0.035 * fileira), caixa.largura * escala * tamanho * VAO_ENTRE_FIGURAS),
        entra: primeira ? -1 : 0.5 + (FILEIRAS.length - 1 - fileira) * 0.75 + Math.abs(afastada) * 0.2,
      };
    }),
  }));
}

// A primeira é a figura da obra: parte do lugar dela e só então desce para a fileira da frente.
function desenharPrimeira(contexto: CanvasRenderingContext2D, sprite: HTMLCanvasElement, caixa: Caixa, x: number, pe: number, t: number): void {
  const entre = (de: number, ate: number) => de + (ate - de) * t;
  const [largo, alto] = [entre(caixa.largura, sprite.width), entre(caixa.altura, sprite.height)];
  contexto.drawImage(sprite, entre(caixa.x + caixa.largura / 2, x) - largo / 2, entre(caixa.y + caixa.altura, pe) - alto, largo, alto);
}

export const multidao: Efeito = {
  nome: 'multidao',
  diz: 'Um só vira muitos: todos fazem igual.',
  frase: 'E cada um quer subir, como todos os outros.',
  pede: [
    { parametro: 'recorte', forma: 'recorte="originais/imagens/obra_recorte.png" (a figura que se repete)' },
    { parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/obra_fundo.jpg" (o fundo sem a figura)' },
  ],
  exemplo: 'efeito=multidao recorte="originais/imagens/obra_recorte.png" fundo_limpo="originais/imagens/obra_fundo.jpg"',
  segundos_minimos: 3,
  segundos_ideais: 4.2,
  som: { nome: 'whoosh_grave', volume: 0.35 },
  camera(escrita, params) {
    return escrita.length ? escrita : [{ x: 0.5, y: 0.55, zoom: 1.3 }, { x: 0.5, y: 0.55, zoom: 1.3 }, { x: 0.5, y: 0.5, zoom: 1 }];
  },
  montar({ canvas, largura, altura, recorte, fundo, proporcao_da_tela = 16 / 9 }) {
    const contexto = canvas.getContext('2d')!;
    const atras = esticar(fundo!, largura, altura);
    const figura = esticar(recorte!, largura, altura);
    const caixa = caixaDaFigura(figura);
    const fileiras = listarFileiras(caixa, largura, altura, proporcao_da_tela).map((f) => ({
      ...f,
      sprite: enevoar(figura, caixa, f.escala, f.nevoa),
      cor: corDoFundo(atras, f.pe),
    }));
    return ({ s }) => {
      contexto.globalAlpha = 1;
      contexto.drawImage(atras, 0, 0);
      for (const { sprite, cor, pe, nevoa, lugares } of fileiras) {
        for (const { x, entra } of lugares) {
          const forca = entra < 0 ? 1 : suave(entra, entra + 0.35, s);
          if (forca <= 0) continue;
          contexto.globalAlpha = forca;
          if (entra < 0) desenharPrimeira(contexto, sprite, caixa, x, pe, suave(0.5, 2, s));
          else contexto.drawImage(sprite, x - sprite.width / 2, pe - sprite.height + (1 - forca) * 24);
        }
        if (nevoa > 0) cobrirBase(contexto, cor, pe, sprite.height * BASE_NA_NEVOA, suave(0.5, 3, s));
      }
    };
  },
};
