// Listas por idioma da comparação entre fala e roteiro. As palavras vêm sem acento.
export type ListasDaFala = {
  negacoes: ReadonlySet<string>;
  muletas: ReadonlySet<string>;
  formasFaladas: Readonly<Record<string, string>>;
  numeros: {
    unidades: Readonly<Record<string, number>>;
    deDezADezenove: Readonly<Record<string, number>>;
    dezenas: Readonly<Record<string, number>>;
    centenas: Readonly<Record<string, number>>;
    escalas: Readonly<Record<string, number>>;
    artigos: ReadonlySet<string>;
    cem: string;
    cento: string;
    antesDeCentoQueNaoConta: string;
    ligacao: string;
    virgula: string;
    porCento: readonly string[];
    metades: ReadonlySet<string>;
  };
};

const PORTUGUES: ListasDaFala = {
  negacoes: new Set(['nao', 'nunca', 'nem', 'nenhum', 'nenhuma', 'ninguem', 'nada', 'sem', 'jamais']),
  muletas: new Set(['ne']),
  formasFaladas: { ce: 'voce', ces: 'voces', ta: 'esta', pra: 'para' },
  numeros: {
    unidades: {
      zero: 0, um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9,
    },
    deDezADezenove: {
      dez: 10, onze: 11, doze: 12, treze: 13, quatorze: 14, catorze: 14, quinze: 15, dezesseis: 16,
      dezessete: 17, dezoito: 18, dezenove: 19,
    },
    dezenas: {
      vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90,
    },
    centenas: {
      duzentos: 200, duzentas: 200, trezentos: 300, trezentas: 300, quatrocentos: 400, quatrocentas: 400,
      quinhentos: 500, quinhentas: 500, seiscentos: 600, seiscentas: 600, setecentos: 700, setecentas: 700,
      oitocentos: 800, oitocentas: 800, novecentos: 900, novecentas: 900,
    },
    escalas: { mil: 1e3, milhao: 1e6, milhoes: 1e6, bilhao: 1e9, bilhoes: 1e9, trilhao: 1e12, trilhoes: 1e12 },
    // Sozinhas, são artigo: a falta delas não é a falta de um número.
    artigos: new Set(['um', 'uma']),
    cem: 'cem',
    cento: 'cento',
    antesDeCentoQueNaoConta: 'por',
    ligacao: 'e',
    virgula: 'virgula',
    porCento: ['por', 'cento'],
    metades: new Set(['meio', 'meia']),
  },
};

const LISTAS_POR_IDIOMA: Readonly<Record<string, ListasDaFala>> = { pt: PORTUGUES };

export const listasDoIdioma = (idioma: string): ListasDaFala | undefined => LISTAS_POR_IDIOMA[idioma.split('-')[0]];
