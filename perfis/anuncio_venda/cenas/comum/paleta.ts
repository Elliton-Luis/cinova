import { lerHex } from '../../../_base/cor.ts';
import type { NomeDoFundo } from './parametros.ts';

export const COR = {
  creme: '#F6EFE0',
  tinta: '#16130F',
  vermelho: '#E6412B', // um tom acima de #E5402A: com a tinta, o contraste passa de 4,5:1
  amarelo: '#F7B928',
  verde: '#1F7A4D',
  branco: '#FFFCF4',
};

export type Fundo = {
  fundo: string;
  raio: string; // raios do fundo: tom que não reduz o contraste do texto
  texto: string;
  placa: string | null; // chapa atrás do destaque; sem ela, o destaque é só a cor
  destaque: string;
  risco: string;
};

// Cada par texto/fundo tem contraste de pelo menos 4,5:1.
export const FUNDOS: Record<NomeDoFundo, Fundo> = {
  creme: { fundo: COR.creme, raio: '#F0E6D0', texto: COR.tinta, placa: COR.vermelho, destaque: COR.tinta, risco: COR.vermelho },
  tinta: { fundo: COR.tinta, raio: '#221D17', texto: COR.creme, placa: null, destaque: COR.amarelo, risco: COR.vermelho },
  vermelho: { fundo: COR.vermelho, raio: '#EC4D36', texto: COR.tinta, placa: COR.tinta, destaque: COR.creme, risco: COR.creme },
  amarelo: { fundo: COR.amarelo, raio: '#FBC440', texto: COR.tinta, placa: COR.tinta, destaque: COR.amarelo, risco: COR.vermelho },
  verde: { fundo: COR.verde, raio: '#1C7048', texto: COR.creme, placa: COR.amarelo, destaque: COR.tinta, risco: COR.vermelho },
};

export type Paleta = { COR: typeof COR; FUNDOS: Record<NomeDoFundo, Fundo>; doCliente: boolean };

// Cores do `perfil.json` de fábrica: com elas, o desenho usa as constantes acima.
const DE_FABRICA = { destaque: '#E5402A', secundario: '#1F7A4D' };

type Rgb = [number, number, number];
const emHex = (c: Rgb): string => `#${c.map((v) => Math.round(v).toString(16).padStart(2, '0')).join('')}`;
const misturar = (de: string, para: string, quanto: number): string => {
  const [a, b] = [lerHex(de)!, lerHex(para)!];
  return emHex(a.map((v, i) => v + (b[i] - v) * quanto) as Rgb);
};
const luz = (cor: string): number => {
  const [r, g, b] = lerHex(cor)!.map((v) => (v / 255 <= 0.03928 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
};
export const contraste = (a: string, b: string): number => (Math.max(luz(a), luz(b)) + 0.05) / (Math.min(luz(a), luz(b)) + 0.05);

// Creme ou tinta: o que se lê melhor sobre a cor.
export const sobre = (cor: string): string => (contraste(cor, COR.tinta) >= contraste(cor, COR.creme) ? COR.tinta : COR.creme);
const oOutro = (cor: string): string => (cor === COR.tinta ? COR.creme : COR.tinta);

// A cor do cliente muda só o necessário para o texto chegar a 4,5:1.
const ajustar = (cor: string): string => {
  let nova = cor;
  for (let i = 0; i < 20 && contraste(nova, sobre(nova)) < 4.6; i++) nova = misturar(nova, '#000000', 0.05);
  return nova;
};
const clarearAte = (cor: string, fundo: string, minimo: number): string => {
  let nova = cor;
  for (let i = 0; i < 20 && contraste(nova, fundo) < minimo; i++) nova = misturar(nova, COR.branco, 0.12);
  return nova;
};
// Matiz em voltas, saturação e luminosidade, de 0 a 1.
const emHsl = (cor: string): [number, number, number] => {
  const [r, g, b] = lerHex(cor)!.map((v) => v / 255);
  const [maior, menor] = [Math.max(r, g, b), Math.min(r, g, b)];
  const [delta, l] = [maior - menor, (maior + menor) / 2];
  if (!delta) return [0, 0, l];
  const h = maior === r ? (g - b) / delta + (g < b ? 6 : 0) : maior === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
  return [h / 6, delta / (1 - Math.abs(2 * l - 1)), l];
};
const deHsl = (h: number, s: number, l: number): string => {
  const a = s * Math.min(l, 1 - l);
  const canal = (n: number) => {
    const k = (n + h * 12) % 12;
    return 255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)));
  };
  return emHex([canal(0), canal(8), canal(4)]);
};

// Preto, branco e cinza: os canais quase não se separam.
const SEM_MATIZ = 24;
const distancia = (a: string, b: string): number => Math.hypot(...lerHex(a)!.map((v, i) => v - lerHex(b)![i]));

// O tom de apoio é a cor mais escura mais clara ou mais funda, sem mudar o matiz: nenhuma cor nova na marca.
function tomDeApoio(escura: string, clara: string): string {
  const [h, s, l] = emHsl(escura);
  const canais = lerHex(escura)!;
  const saturacao = Math.max(...canais) - Math.min(...canais) < SEM_MATIZ ? 0 : s * 0.75;
  const passos = l < 0.45 ? [0.18, 0.26, 0.34, -0.16, 0.44] : [-0.18, -0.26, 0.18, -0.36, 0.3];
  const tons = passos.map((passo) => deHsl(h, saturacao, Math.min(0.94, Math.max(0.06, l + passo))));
  // Serve o primeiro que se lê, sem ajuste, e que não se confunde com as 2 cores nem com o preto.
  const serve = tons.find((t) => contraste(t, sobre(t)) >= 4.6 && distancia(t, escura) >= 40 && distancia(t, clara) >= 40 && distancia(t, COR.tinta) >= 40);
  return serve ?? ajustar(tons[0]);
}

const raioDe = (cor: string): string => misturar(cor, sobre(cor) === COR.tinta ? '#FFFFFF' : '#000000', 0.07);

export function criarPaleta(destaque?: string, secundario?: string): Paleta {
  const proprio = (cor: string | undefined, deFabrica: string): string | null =>
    lerHex(cor) && cor!.trim().toUpperCase() !== deFabrica ? emHex(lerHex(cor)!) : null;
  const cor1 = proprio(destaque, DE_FABRICA.destaque);
  const cor2 = proprio(secundario, DE_FABRICA.secundario);
  if (!cor1 && !cor2) return { COR, FUNDOS, doCliente: false };

  const p = ajustar(cor1 ?? COR.vermelho);
  const s = ajustar(cor2 ?? COR.amarelo);
  const [escura, clara] = luz(p) <= luz(s) ? [p, s] : [s, p];
  const a = tomDeApoio(escura, clara);
  const visivel = (cor: string, fundo: string, outra: string) => (contraste(cor, fundo) >= 1.8 ? cor : outra);
  const placaDoApoio = contraste(s, a) >= 1.8 ? s : sobre(a);
  return {
    doCliente: true,
    COR: { ...COR, vermelho: p, amarelo: s, verde: a },
    FUNDOS: {
      creme: { ...FUNDOS.creme, placa: p, destaque: sobre(p), risco: visivel(p, COR.creme, COR.tinta) },
      tinta: { ...FUNDOS.tinta, destaque: clarearAte(s, COR.tinta, 4.6), risco: clarearAte(p, COR.tinta, 2) },
      vermelho: { fundo: p, raio: raioDe(p), texto: sobre(p), placa: sobre(p), destaque: oOutro(sobre(p)), risco: oOutro(sobre(p)) },
      amarelo: { fundo: s, raio: raioDe(s), texto: sobre(s), placa: sobre(s), destaque: contraste(s, sobre(s)) >= 4.5 ? s : oOutro(sobre(s)), risco: visivel(p, s, sobre(s)) },
      verde: { fundo: a, raio: raioDe(a), texto: sobre(a), placa: placaDoApoio, destaque: sobre(placaDoApoio), risco: visivel(p, a, sobre(a)) },
    },
  };
}
