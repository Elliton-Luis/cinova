// Junta a fala em trechos de legenda de até 2 linhas. A legenda e o .srt usam os mesmos trechos.
import type { FalaTimeline } from '../contratos.ts';
import { palavrasVisiveis } from '../roteiro/palavras.ts';
import { marcarCitadas } from './trechos_citados.ts';

export type TrechoDeLegenda = { inicio_s: number; fim_s: number; linhas: string[] };
type Palavra = { texto: string; inicio: number; fim: number; fala: string; cena: string; citada: boolean };

const PAUSA_QUE_SEPARA_S = 0.7;
const SOBRA_APOS_A_FALA_S = 0.35;
const CUSTO_DO_BLOCO = 10;
const CUSTO_DO_CORTE_NO_MEIO = 30;
const CUSTO_DE_PASSAR_DA_VIRGULA = 25;
const CUSTO_DA_PALAVRA_SOZINHA = 1000;
const CUSTO_DO_DESEQUILIBRIO = 8;
const FIM_DE_FRASE = /[.?!…]["”')]*$/;
const PAUSA_NO_TEXTO = /[,;:—]["”')]*$/;

// `textosCitados`: por cena, o texto grande que dispensa legenda.
function listarPalavras(falas: FalaTimeline[], fps: number, textosCitados: Map<string, string>): Palavra[] {
  const palavras = falas.flatMap((f) =>
    palavrasVisiveis(f).map((p) => ({ texto: p.texto, inicio: (f.inicio + p.tempo[0]) / fps, fim: (f.inicio + p.tempo[1]) / fps, fala: f.id, cena: f.id.replace(/_\d+$/, ''), citada: false })),
  );
  for (const [cena, textoGrande] of textosCitados) {
    const daCena = palavras.filter((p) => p.cena === cena);
    marcarCitadas(daCena.map((p) => p.texto), textoGrande).forEach((citada, i) => (daCena[i].citada = citada));
  }
  return palavras;
}

// Uma linha quando cabe; senão duas, do tamanho mais parecido. null quando não cabe em duas.
export function quebrarEmAteDuasLinhas(palavras: string[], maximo: number): string[] | null {
  const inteira = palavras.join(' ');
  if (inteira.length <= maximo || palavras.length === 1) return [inteira];
  const opcoes = palavras.slice(1).map((_, i) => [palavras.slice(0, i + 1).join(' '), palavras.slice(i + 1).join(' ')]);
  const maior = (linhas: string[]) => Math.max(...linhas.map((l) => l.length));
  const melhor = opcoes.reduce((a, b) => (maior(b) < maior(a) ? b : a));
  return maior(melhor) <= maximo ? melhor : null;
}

// Uma frase acaba na pontuação final, no fim da fala, numa pausa longa ou antes de uma citação escondida.
function separarFrases(palavras: Palavra[]): Palavra[][] {
  const frases: Palavra[][] = [];
  let aberta: Palavra[] | null = null;
  for (const palavra of palavras) {
    if (palavra.citada) aberta = null;
    else {
      const anterior = aberta?.[aberta.length - 1];
      if (anterior && (anterior.fala !== palavra.fala || palavra.inicio - anterior.fim > PAUSA_QUE_SEPARA_S)) aberta = null;
      if (!aberta) frases.push((aberta = []));
      aberta.push(palavra);
      if (FIM_DE_FRASE.test(palavra.texto)) aberta = null;
    }
  }
  return frases;
}

// Quanto pior o bloco, maior o custo: corte fora de vírgula ou pausa, palavra sozinha e bloco desigual.
function custoDoBloco(frase: Palavra[], de: number, ate: number, maximo: number): number {
  const bloco = frase.slice(de, ate).map((p) => p.texto);
  if (ate - de > 1 && !quebrarEmAteDuasLinhas(bloco, maximo)) return Infinity;
  const noLugar = ate === frase.length || PAUSA_NO_TEXTO.test(bloco[bloco.length - 1]);
  // Cortar no meio depois de passar por uma vírgula é pior: a vírgula era o lugar do corte.
  const passou = bloco.slice(0, -1).some((p) => PAUSA_NO_TEXTO.test(p)) ? CUSTO_DE_PASSAR_DA_VIRGULA : 0;
  const corte = noLugar ? 0 : CUSTO_DO_CORTE_NO_MEIO + passou;
  const sozinha = ate - de === 1 && frase.length > 1 ? CUSTO_DA_PALAVRA_SOZINHA : 0;
  const folga = Math.max(0, maximo * 2 - bloco.join(' ').length) / (maximo * 2);
  return CUSTO_DO_BLOCO + corte + sozinha + folga * folga * CUSTO_DO_DESEQUILIBRIO;
}

// Divide a frase nos blocos de menor custo somado.
function dividirFrase(frase: Palavra[], maximo: number): Palavra[][] {
  const custo = new Array<number>(frase.length + 1).fill(0);
  const corte = new Array<number>(frase.length).fill(frase.length);
  for (let de = frase.length - 1; de >= 0; de--) {
    custo[de] = Infinity;
    for (let ate = de + 1; ate <= frase.length; ate++) {
      const doBloco = custoDoBloco(frase, de, ate, maximo);
      // O bloco que não cabe em duas linhas não volta a caber com mais palavras.
      if (doBloco === Infinity) break;
      const total = doBloco + custo[ate];
      if (total < custo[de]) [custo[de], corte[de]] = [total, ate];
    }
  }
  const blocos: Palavra[][] = [];
  for (let de = 0; de < frase.length; de = corte[de]) blocos.push(frase.slice(de, corte[de]));
  return blocos;
}

export function montarTrechosDeLegenda(falas: FalaTimeline[], fps: number, maximo: number, textosCitados = new Map<string, string>()): TrechoDeLegenda[] {
  const palavras = listarPalavras(falas, fps, textosCitados);
  return separarFrases(palavras).flatMap((frase) => dividirFrase(frase, maximo)).map((grupo) => {
    const textos = grupo.map((p) => p.texto);
    const ultima = grupo[grupo.length - 1];
    const proxima = palavras[palavras.indexOf(ultima) + 1]?.inicio ?? Infinity;
    return {
      inicio_s: grupo[0].inicio,
      fim_s: Math.min(proxima, ultima.fim + SOBRA_APOS_A_FALA_S),
      linhas: quebrarEmAteDuasLinhas(textos, maximo) ?? [textos.join(' ')],
    };
  });
}
