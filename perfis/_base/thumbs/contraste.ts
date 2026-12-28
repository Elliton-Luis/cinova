// Contraste entre duas cores (WCAG). A cor forte do tema clareia até dar leitura no fundo.
import { lerCor } from './pincel.ts';

const CONTRASTE_MINIMO = 4.5;
const PASSOS = 20;

type Rgb = number[];

function medirLuz(cor: Rgb): number {
  const [r, g, b] = cor.map((c) => (c / 255 <= 0.04045 ? c / 255 / 12.92 : ((c / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function medirContraste(a: Rgb, b: Rgb): number {
  const [menor, maior] = [medirLuz(a), medirLuz(b)].sort((x, y) => x - y);
  return (maior + 0.05) / (menor + 0.05);
}

// Mistura a cor com o claro, aos poucos, até passar do mínimo.
export function clarearAteLer(cor: string, claro: string, fundo: string): string {
  const [de, para, atras] = [cor, claro, fundo].map(lerCor);
  for (let passo = 0; passo <= PASSOS; passo++) {
    const mistura = de.map((c, k) => Math.round(c + ((para[k] - c) * passo) / PASSOS));
    if (medirContraste(mistura, atras) >= CONTRASTE_MINIMO) return `rgb(${mistura.join(',')})`;
  }
  return claro;
}
