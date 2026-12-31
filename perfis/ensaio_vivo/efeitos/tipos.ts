// O contrato de um efeito do `vivo_quadro`. Um efeito novo é um arquivo nesta pasta e uma linha em `registro.ts`.
import type { PontoDeCamera } from '../parametros.ts';

export type Params = Record<string, unknown>;
export type Requisito = { parametro: string; forma: string; vale?: (params: Params) => boolean };

// `s`: segundos do efeito, de 0 a `segundos_ideais`. `u`: a fração, de 0 a 1.
export type Instante = { s: number; u: number; cena?: number }; // `cena`: a fração da cena, que move a câmera; sem ela, vale `u`
export type Desenho = (instante: Instante) => void;

export type Recursos = {
  canvas: HTMLCanvasElement; // já no tamanho da pintura
  largura: number;
  altura: number;
  imagem: HTMLImageElement;
  recorte?: HTMLImageElement;
  fundo?: HTMLImageElement;
  proporcao_da_tela?: number; // largura sobre altura; sem ela, vale 16:9
  params: Params;
  camera: PontoDeCamera[]; // a que o roteiro escreveu
};

export type Efeito = {
  nome: string;
  diz: string; // a ideia, em até 60 caracteres
  frase: string; // um exemplo de fala
  pede: Requisito[];
  exemplo: string; // os parâmetros, prontos para copiar
  segundos_minimos: number; // a cena mais curta: o efeito acaba 0,5 s antes do fim dela
  segundos_ideais: number;
  som: { nome: string; volume: number; duracao_s?: number }; // o de quem não tem `montar` vem do perfil.json
  camera?: (escrita: PontoDeCamera[], params: Params) => PontoDeCamera[]; // sem isto, vale a do roteiro
  montar?: (recursos: Recursos) => Desenho; // sem isto, a cena tem o seu componente
};
