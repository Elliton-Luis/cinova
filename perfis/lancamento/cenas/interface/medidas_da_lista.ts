// Onde ficam os cartões e o botão dentro da tela do aparelho (coordenadas da própria tela).
import { limitar } from '../comum/ritmo.ts';

type Tela = { w: number; h: number };

const EM_PE = { lado: 32, status: 62, topo: 132, dias: 126, vao: 22, cartao: 156, rodape: 156 };
const DEITADO = { menu: 340, lado: 40, barra: 58, topo: 122, vao: 20, cartao: 150, rodape: 30 };
const MAXIMO_COM_A_FAIXA = 5;

export function medidasDaLista(total: number, tela: Tela, deitado: boolean, semFaixa = false) {
  // A faixa de dias ou de abas do celular sai quando a lista está cheia.
  const comFaixa = !deitado && !semFaixa && total <= MAXIMO_COM_A_FAIXA;
  const m = deitado ? DEITADO : EM_PE;
  const x = deitado ? DEITADO.menu + DEITADO.lado : EM_PE.lado;
  const y = deitado ? DEITADO.barra + DEITADO.topo : EM_PE.status + EM_PE.topo + (comFaixa ? EM_PE.dias : 16);
  const sobra = tela.h - y - m.rodape;
  const altura = limitar((sobra - m.vao * (total - 1)) / Math.max(1, total), 60, m.cartao);
  const largura = tela.w - x - m.lado;
  const botao = deitado
    ? { x: tela.w - 320, y: DEITADO.barra + 20, w: 280, h: 82 }
    : { x: EM_PE.lado, y: tela.h - 132, w: tela.w - 2 * EM_PE.lado, h: 102 };
  return { comFaixa, x, largura, altura, passo: altura + m.vao, y, botao };
}

export { EM_PE as LISTA_EM_PE, DEITADO as LISTA_DEITADA };
