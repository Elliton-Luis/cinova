// Reduz um texto aos termos que a comparação usa, sem perder o trecho original de cada um.
import type { ListasDaFala } from './listas_da_fala.ts';
import { lerNumero } from './numeros_por_extenso.ts';
import { dividirPalavras } from './palavras.ts';
import { normalizarPalavra } from './tempo_dos_elementos.ts';

export type Termo = { chave: string; negacao: boolean; numero: boolean; cena: string; de: number; ate: number };
export type TextoEmTermos = { originais: string[]; termos: Termo[] };
type Palavra = { texto: string; cena: string; original: number; frase: number };

// Só o hífen marca corte; o travessão é pontuação.
const TRECHO_CORTADO = /[\p{L}\p{N}]-+[.,!?…;:"”')]*$/u;
export const FIM_DE_FRASE = /[.?!…]["”')]*$/;
// "14h" e "14h00" são "14 horas"; em "14h30", os minutos ficam.
const HORA_EM_DIGITOS = /(\d)h(?:00(?!\d))?(?!\p{L})/giu;
// Cada grupo de dígitos é um número: "24/7" e "14h30" têm dois.
const NUMEROS_E_PALAVRAS = /\d+(?:\.\d{3})*(?:,\d+)?|[^\d\-–—/]+/g;
const SIMBOLO_DE_MOEDA = /^(R|US)\$/i;

function separarPalavra(pedaco: string, listas: ListasDaFala | undefined): string[] {
  const escrito = pedaco.replace(SIMBOLO_DE_MOEDA, '').replace(HORA_EM_DIGITOS, '$1 horas ');
  const partes = (escrito.match(NUMEROS_E_PALAVRAS) ?? [])
    .map((p) => (/^\d/.test(p) ? p.replace(/\./g, '').replace(',', '.') : normalizarPalavra(p)))
    .filter(Boolean);
  return /\d\s*%/.test(pedaco) ? [...partes, ...(listas?.numeros.porCento ?? [])] : partes;
}

// A negação e o número ditos por inteiro ficam, mesmo com o hífen depois.
function foiCortada(palavra: string, listas: ListasDaFala | undefined): boolean {
  if (!TRECHO_CORTADO.test(palavra)) return false;
  return !separarPalavra(palavra, listas).some(
    (p) => listas && (listas.negacoes.has(p) || lerNumero([p], 0, listas.numeros)),
  );
}

// Gagueira é repetição na mesma frase e na mesma cena. Partes de uma mesma palavra e zeros de casa decimal ficam.
function repeteAnterior(limpas: Palavra[], palavra: Palavra, listas: ListasDaFala | undefined): boolean {
  const anterior = limpas.at(-1);
  if (anterior?.texto !== palavra.texto || anterior.frase !== palavra.frase || anterior.cena !== palavra.cena) return false;
  const casaDecimal = limpas.at(-2)?.texto === listas?.numeros.virgula;
  return anterior.original !== palavra.original && !casaDecimal;
}

// Trecho cortado, muleta e gagueira ficam fora; a forma falada vira a escrita.
function limparPalavras(originais: Palavra[], listas: ListasDaFala | undefined): Palavra[] {
  const limpas: Palavra[] = [];
  for (const palavra of originais) {
    if (foiCortada(palavra.texto, listas)) continue;
    for (const parte of separarPalavra(palavra.texto, listas)) {
      const nova = { ...palavra, texto: listas?.formasFaladas[parte] ?? parte };
      if (listas?.muletas.has(nova.texto) || repeteAnterior(limpas, nova, listas)) continue;
      limpas.push(nova);
    }
  }
  return limpas;
}

function juntarNumeros(palavras: Palavra[], listas: ListasDaFala): Termo[] {
  const textos = palavras.map((p) => p.texto);
  const termos: Termo[] = [];
  for (let i = 0; i < palavras.length; ) {
    const lido = lerNumero(textos, i, listas.numeros);
    const fim = lido?.fim ?? i + 1;
    const artigo = fim === i + 1 && listas.numeros.artigos.has(textos[i]);
    termos.push({
      chave: lido ? String(lido.valor) : textos[i],
      negacao: listas.negacoes.has(textos[i]),
      numero: Boolean(lido) && !artigo,
      cena: palavras[i].cena,
      de: palavras[i].original,
      ate: palavras[fim - 1].original,
    });
    i = fim;
  }
  return termos;
}

export function lerTermos(partes: { cena: string; texto: string }[], listas: ListasDaFala | undefined, idioma: string): TextoEmTermos {
  const originais = partes.flatMap(({ cena, texto }) => dividirPalavras(texto, idioma).map((p) => ({ texto: p, cena })));
  let frase = 0;
  const numeradas = originais.map((p, original) => ({ ...p, original, frase: FIM_DE_FRASE.test(p.texto) ? frase++ : frase }));
  const palavras = limparPalavras(numeradas, listas);
  const termos = listas
    ? juntarNumeros(palavras, listas)
    : palavras.map((p) => ({ chave: p.texto, negacao: false, numero: false, cena: p.cena, de: p.original, ate: p.original }));
  return { originais: originais.map((p) => p.texto), termos };
}
