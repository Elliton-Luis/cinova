// O texto dos parâmetros de posição do ensaio vivo. Posições são frações da imagem, de 0 a 1.
import { txt } from '../_base/leitura_de_params.ts';

type Params = Record<string, unknown>;
export type Posicao = { x: number; y: number };
export type PontoDeCamera = Posicao & { zoom: number };

const MAXIMO_DE_PONTOS_DA_CAMERA = 5;

const lerNumeros = (texto: string): number[] => texto.split(',').map((n) => (n.trim() ? Number(n) : NaN));

const lerPontos = (texto: string): number[][] => texto.split(';').map((t) => t.trim()).filter(Boolean).map(lerNumeros);

export function lerCamera(params: Params): PontoDeCamera[] {
  return lerPontos(txt(params, 'camera'))
    .filter((n) => n.length === 3 && n.every(Number.isFinite))
    .slice(0, MAXIMO_DE_PONTOS_DA_CAMERA)
    .map(([x, y, zoom]) => ({ x, y, zoom }));
}

/** Vazio com menos de 3 pontos ou com ponto fora da imagem. */
export function lerPoligono(texto: string): Posicao[] {
  const pontos = lerPontos(texto);
  const vale = pontos.length >= 3 && pontos.every((p) => p.length === 2 && p.every((n) => n >= 0 && n <= 1));
  return vale ? pontos.map(([x, y]) => ({ x, y })) : [];
}

/** `area="y"` do chão que cai; null fora de 0 a 1. */
export function lerAlturaDoChao(params: Params): number | null {
  const texto = txt(params, 'area').trim();
  const y = Number(texto);
  return texto && y > 0 && y < 1 ? y : null;
}

export function lerAureola(params: Params): (Posicao & { raio: number }) | null {
  const [x, y, raio] = lerNumeros(txt(params, 'aureola'));
  return [x, y, raio].every(Number.isFinite) && raio > 0 ? { x, y, raio } : null;
}
