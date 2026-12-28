import { escreverLinhas, quebrar, type Linha, type LinhaPosta } from './linhas.ts';
import { fundoComObra, type Desenho, type Pincel } from './pincel.ts';
import { criarSorteio } from './ruido.ts';

const INCLINACAO = -0.035;

// Traço de caneta grossa, de bordas irregulares.
function riscar(pincel: Pincel, { x, base, medida }: LinhaPosta, cor: string): void {
  const sorteio = criarSorteio('risco');
  const espessura = Math.max(20, medida.subida * 0.16);
  const meio = base - medida.subida * 0.4;
  const fim = medida.largura + 30;
  pincel.beginPath();
  for (let a = -24; a < fim; a += 16) pincel.lineTo(x + a, meio - espessura / 2 + sorteio() * 5 + (a - medida.largura / 2) * INCLINACAO);
  for (let a = fim; a > -24; a -= 16) pincel.lineTo(x + a - 6, meio + espessura / 2 - sorteio() * 6 + (a - medida.largura / 2) * INCLINACAO);
  pincel.closePath();
  pincel.fillStyle = cor;
  pincel.fill();
}

export const desenharRisco: Desenho = (quadro) => {
  fundoComObra(quadro);
  const { params, cores } = quadro.dados;
  const acima: Linha[] = quebrar(params.texto, true).map((texto) => ({ texto, tamanho: 183, cor: cores.claro }));
  const linhas: Linha[] = [
    ...acima,
    { texto: params.risco, tamanho: 247, cor: cores.claro },
    { texto: params.resposta, tamanho: 320, cor: cores.forte },
  ];
  const postas = escreverLinhas(quadro, linhas);
  riscar(quadro.pincel, postas[acima.length], cores.carimbo);
};
