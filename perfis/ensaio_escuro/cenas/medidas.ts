// Escolhe o tamanho da fonte por estimativa da largura das letras: sem medir o DOM, o render não muda.
// `minimo`: a menor letra que se lê; 30 em 1920×1080 e 36 em 1080×1920.
export type Caixa = { largura: number; altura: number; maxima: number; entrelinha: number; larguraDaLetra: number; minimo?: number };

const TAMANHO_MINIMO = 30;
const PASSO = 2;
const ESPACO = 0.3;

function larguraDaPalavra(palavra: string, larguraDaLetra: number): number {
  let soma = 0;
  for (const letra of palavra) {
    if (/[\p{Script=Han}\p{Script=Hiragana}\p{Script=Katakana}]/u.test(letra)) soma += 2.1;
    else if (/[iljtfrI.,:;'!|()]/.test(letra)) soma += 0.65;
    else if (/[mwMW@]/.test(letra)) soma += 1.6;
    else if (/\p{Lu}/u.test(letra)) soma += 1.35;
    else soma += 1;
  }
  return soma * larguraDaLetra;
}

function contarLinhas(larguras: number[], largura: number): number {
  let linhas = 1;
  let usado = 0;
  for (const w of larguras) {
    if (usado && usado + ESPACO + w > largura) {
      linhas++;
      usado = w;
    } else usado += (usado ? ESPACO : 0) + w;
  }
  return linhas;
}

export function alturaDoTexto(texto: string, tamanho: number, caixa: Pick<Caixa, 'largura' | 'entrelinha' | 'larguraDaLetra'>): number {
  if (!texto.trim()) return 0;
  const larguras = texto.split(/\s+/).filter(Boolean).map((p) => larguraDaPalavra(p, caixa.larguraDaLetra));
  return contarLinhas(larguras, caixa.largura / tamanho) * tamanho * caixa.entrelinha;
}

export function tamanhoQueCabe(texto: string, caixa: Caixa): number {
  const larguras = texto.split(/\s+/).filter(Boolean).map((p) => larguraDaPalavra(p, caixa.larguraDaLetra));
  const maior = Math.max(0, ...larguras);
  const minimo = Math.round(caixa.minimo ?? TAMANHO_MINIMO);
  for (let tamanho = Math.round(caixa.maxima); tamanho > minimo; tamanho -= PASSO) {
    const largura = caixa.largura / tamanho;
    if (maior <= largura && contarLinhas(larguras, largura) * tamanho * caixa.entrelinha <= caixa.altura) {
      return tamanho;
    }
  }
  return minimo;
}

// Largura média da letra minúscula, em "em", de cada fonte do perfil.
export const LARGURA_DA_LETRA = { titulo: 0.53, corpo: 0.54, carimbo: 0.42, chapeu: 0.66 };
