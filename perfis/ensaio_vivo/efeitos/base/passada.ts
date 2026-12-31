// O começo comum dos efeitos de pixel: a tela, a obra, o fundo e os campos de ruído.
import type { Recursos } from '../tipos.ts';
import { criarTelaGl } from './gl.ts';
import { ruido } from './ruido.ts';
import { esticar } from './tela2d.ts';

// Os efeitos contam distâncias como se a pintura tivesse esta largura.
const LARGURA_DE_MEDIDA = 1280;

export function prepararPassada({ canvas, largura, altura, imagem, fundo }: Recursos) {
  const tela = criarTelaGl(canvas);
  const obra = esticar(imagem, largura, altura);
  const [w, h] = [Math.round(obra.width / 2), Math.round(obra.height / 2)];
  const campo = (dados: Float32Array) => tela.campo(dados, w, h);
  return {
    tela,
    obra: tela.textura(obra),
    fundo: fundo ? tela.textura(esticar(fundo, largura, altura)) : null,
    grade: { largura: w, altura: h },
    medida: [LARGURA_DE_MEDIDA, (LARGURA_DE_MEDIDA * obra.height) / obra.width],
    campo,
    ruido: (celulas: number, oitavas: number, semente: number) => campo(ruido(w, h, celulas, oitavas, semente)),
  };
}
