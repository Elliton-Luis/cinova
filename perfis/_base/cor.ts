// Contas de cor para as cores do cliente, sem React.
// `#RGB` ou `#RRGGBB`; outro texto não é cor.
export function lerHex(cor: string | undefined): [number, number, number] | null {
  const hex = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.exec(cor?.trim() ?? '')?.[1];
  if (!hex) return null;
  const cheio = hex.length === 3 ? [...hex].map((c) => c + c).join('') : hex;
  return [0, 2, 4].map((i) => parseInt(cheio.slice(i, i + 2), 16)) as [number, number, number];
}

type CoresDaMarca = { destaque: string; destaque_secundario?: string };

// A cor do cliente fora do hex não vale: fica a do `perfil.json` de fábrica.
export function comCoresValidas<T extends CoresDaMarca>(tema: T, fabrica: CoresDaMarca): T {
  const valida = (cor: string, reserva: string): string => (lerHex(cor) ? cor.trim() : reserva);
  const { destaque, destaque_secundario: segunda } = tema;
  return {
    ...tema,
    destaque: valida(destaque, fabrica.destaque),
    destaque_secundario: segunda === undefined ? undefined : valida(segunda, fabrica.destaque_secundario ?? fabrica.destaque),
  };
}

const canais = (cor: string): number[] => {
  const h = cor.replace('#', '');
  const seis = h.length === 3 ? [...h].map((c) => c + c).join('') : h;
  return [0, 2, 4].map((i) => parseInt(seis.slice(i, i + 2), 16));
};

export function misturar(de: string, para: string, quanto: number): string {
  const b = canais(para);
  return `#${canais(de).map((v, i) => Math.round(v + (b[i] - v) * quanto).toString(16).padStart(2, '0')).join('')}`;
}

const luz = (cor: string): number => {
  const [r, g, b] = canais(cor).map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};

export const contraste = (a: string, b: string): number => {
  const [claro, escuro] = [luz(a), luz(b)].sort((x, y) => y - x);
  return (claro + 0.05) / (escuro + 0.05);
};

const CONTRASTE_DO_TEXTO = 4.5;

// Texto em cor: se a cor do cliente não der leitura, ela escurece até dar.
export function corLegivel(cor: string, fundo: string, reserva: string): string {
  for (let quanto = 0; quanto < 1; quanto += 0.1) {
    const tom = misturar(cor, reserva, quanto);
    if (contraste(tom, fundo) >= CONTRASTE_DO_TEXTO) return tom;
  }
  return reserva;
}

// Letra sobre um botão: branca ou tinta, a que ler melhor.
export const corSobre = (fundo: string, clara: string, escura: string): string =>
  contraste(clara, fundo) >= contraste(escura, fundo) ? clara : escura;

const PASSO_DO_AJUSTE = 0.02;

// Fundo na cor do cliente com texto em cima: a cor muda só o necessário para a letra se ler.
export function fundoComLetra(cor: string, clara: string, escura: string): { fundo: string; letra: string } {
  const letra = corSobre(cor, clara, escura);
  const paraLonge = luz(letra) > luz(cor) ? '#000000' : '#ffffff';
  let fundo = cor;
  for (let quanto = PASSO_DO_AJUSTE; quanto <= 1 && contraste(letra, fundo) < CONTRASTE_DO_TEXTO; quanto += PASSO_DO_AJUSTE) {
    fundo = misturar(cor, paraLonge, quanto);
  }
  return { fundo, letra };
}

// Matiz (0 a 6), saturação e luminosidade (0 a 1).
function paraHsl(cor: string): [number, number, number] {
  const [r, g, b] = canais(cor).map((v) => v / 255);
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [d, l] = [maior - menor, (maior + menor) / 2];
  if (d === 0) return [0, 0, l];
  const h = maior === r ? (g - b) / d : maior === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [(h + 6) % 6, d / (1 - Math.abs(2 * l - 1)), l];
}

function deHsl(h: number, s: number, l: number): string {
  const a = s * Math.min(l, 1 - l);
  const canal = (n: number) => {
    const k = (n + h * 2) % 12;
    return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0');
  };
  return `#${canal(0)}${canal(8)}${canal(4)}`;
}

const PASSO_DA_LUZ = 0.01;
const AVIVAR = 1.15;
const SATURACAO_DE_COR = 0.15; // abaixo disto é cinza, e cinza continua cinza

// A cor da marca muda só a luminosidade, o mínimo que `serve` pede: o matiz fica.
export function noMatiz(cor: string, serve: (tom: string) => boolean, reserva: string): string {
  if (serve(cor)) return cor;
  const [h, s, l] = paraHsl(cor);
  const viva = s > SATURACAO_DE_COR ? Math.min(1, s * AVIVAR) : s;
  for (let delta = PASSO_DA_LUZ; delta <= 1; delta += PASSO_DA_LUZ) {
    const tom = [l + delta, l - delta].filter((v) => v >= 0 && v <= 1).map((v) => deHsl(h, viva, v)).find(serve);
    if (tom) return tom;
  }
  return reserva;
}
