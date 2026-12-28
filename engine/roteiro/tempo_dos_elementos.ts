// Quando cada elemento de uma cena entra, em quadros contados do começo da cena.
import type { FalaTimeline } from '../contratos.ts';
import { dividirPalavras, palavrasVisiveis } from './palavras.ts';

export type PalavraDaCena = { texto: string; inicio: number; fim: number };
// `semSegurar`: a cena anterior não pode cobrir o começo desta.
export type TempoDaCena = { duracao: number; fps: number; semSegurar?: boolean };
// `noComeco`: título e imagem principal. `quando`: "palavra" ou "palavra#2".
export type ElementoDaCena = { texto: string; quando?: string; noComeco?: boolean };
export type PalavraDaFrase = { texto: string; inicio: number };

const FRACAO_DOS_INTERVALOS = 0.6;
const PRAZO_ANTES_DO_FIM_S = 0.7;
const PRAZO_DO_COMECO_S = 0.3;
const LETRAS_DA_PALAVRA_CHAVE = 4;

export const normalizarPalavra = (palavra: string): string =>
  palavra
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]/gu, '');

export function listarPalavrasDaCena(
  falas: FalaTimeline[],
  cena: { inicio: number; duracao: number },
): PalavraDaCena[] {
  const fimDaCena = cena.inicio + cena.duracao;
  return falas
    .filter((f) => f.palavras?.some(Boolean) && f.inicio < fimDaCena && f.inicio + f.duracao > cena.inicio)
    .flatMap((f) =>
      palavrasVisiveis(f).map((p) => ({
        texto: p.texto,
        inicio: f.inicio - cena.inicio + p.tempo[0],
        fim: f.inicio - cena.inicio + p.tempo[1],
      })),
    )
    .filter((p) => p.fim > 0 && p.inicio < cena.duracao);
}

const ultimoQuadroDeEntrada = ({ duracao, fps }: TempoDaCena): number =>
  Math.max(0, duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps));

const quadroDoIntervalo = (indice: number, total: number, duracao: number): number =>
  Math.round((indice * duracao * FRACAO_DOS_INTERVALOS) / total);

function quadroDaOcorrencia(palavra: string, ocorrencia: number, palavras: PalavraDaCena[]): number | null {
  const procurada = normalizarPalavra(palavra);
  if (!procurada) return null;
  const achadas = palavras.filter((p) => normalizarPalavra(p.texto) === procurada);
  return achadas[ocorrencia - 1]?.inicio ?? null;
}

/** null sem `quando_` ou quando a palavra não é dita. */
export function quadroMandado(quando: string | undefined, palavras: PalavraDaCena[]): number | null {
  if (!quando?.trim()) return null;
  const [palavra, numero] = quando.split('#');
  return quadroDaOcorrencia(palavra, Math.max(1, Math.trunc(Number(numero)) || 1), palavras);
}

function quadroDaPalavraChave(texto: string, palavras: PalavraDaCena[]): number | null {
  const doTexto = dividirPalavras(texto).map(normalizarPalavra).filter(Boolean);
  const letras = (p: string) => p.match(/\p{L}/gu)?.length ?? 0;
  const chave = doTexto.find((p) => letras(p) >= LETRAS_DA_PALAVRA_CHAVE) ?? doTexto[0];
  return chave ? quadroDaOcorrencia(chave, 1, palavras) : null;
}

/** Os elementos vêm na ordem da leitura, com o carimbo por último. */
export function calcularEntradaDosElementos(
  elementos: ElementoDaCena[],
  palavras: PalavraDaCena[],
  tempo: TempoDaCena,
): number[] {
  const limite = ultimoQuadroDeEntrada(tempo);
  // Elemento vazio não ocupa lugar. A imagem não tem texto, mas é marcada com `noComeco`.
  const conta = elementos.map((e) => Boolean(e.noComeco) || e.texto.trim() !== '');
  const total = conta.filter(Boolean).length;
  const mandados = elementos.map((e, i) => (conta[i] ? quadroMandado(e.quando, palavras) : null));
  let piso = 0;
  let lugar = 0;
  const entradas = elementos.map((elemento, i) => {
    if (!conta[i]) return piso;
    const posicao = lugar++;
    const mandado = mandados[i];
    const livre = () =>
      quadroDaPalavraChave(elemento.texto, palavras) ?? quadroDoIntervalo(posicao, total, tempo.duracao);
    const quadro = mandado ?? Math.max(piso, elemento.noComeco ? 0 : livre());
    const entrada = Math.round(Math.min(limite, Math.max(0, quadro)));
    piso = Math.max(piso, entrada);
    return entrada;
  });

  // Quem vem antes de um título ou imagem principal também entra no começo.
  const prazo = Math.min(limite, Math.floor(PRAZO_DO_COMECO_S * tempo.fps));
  let teto = Infinity;
  for (let i = elementos.length - 1; i >= 0; i--) {
    if (mandados[i] !== null) continue;
    if (elementos[i].noComeco) teto = prazo;
    entradas[i] = Math.min(entradas[i], teto);
  }
  return entradas;
}

// Maior sequência comum: uma palavra repetida lá no fim não arrasta o resto da frase.
function casarNaOrdem(escritas: string[], ditas: string[]): (number | null)[] {
  const tamanho = Array.from({ length: escritas.length + 1 }, () => new Array<number>(ditas.length + 1).fill(0));
  for (let i = escritas.length - 1; i >= 0; i--) {
    for (let j = ditas.length - 1; j >= 0; j--) {
      tamanho[i][j] =
        escritas[i] === ditas[j] ? tamanho[i + 1][j + 1] + 1 : Math.max(tamanho[i + 1][j], tamanho[i][j + 1]);
    }
  }
  const casadas: (number | null)[] = escritas.map(() => null);
  for (let i = 0, j = 0; i < escritas.length && j < ditas.length; ) {
    if (escritas[i] === ditas[j]) casadas[i++] = j++;
    else if (tamanho[i][j + 1] === tamanho[i][j]) j++;
    else i++;
  }
  return casadas;
}

export function calcularEntradaDaFrase(
  texto: string,
  palavras: PalavraDaCena[],
  tempo: TempoDaCena,
): PalavraDaFrase[] {
  const termos = dividirPalavras(texto);
  const casadas = casarNaOrdem(
    termos.map(normalizarPalavra),
    palavras.map((p) => normalizarPalavra(p.texto)),
  );
  const primeira = casadas.find((j) => j !== null);
  const limite = ultimoQuadroDeEntrada(tempo);
  let anterior = primeira === undefined || primeira === null ? 0 : palavras[primeira].inicio;
  return termos.map((termo, i) => {
    const j = casadas[i];
    if (primeira === undefined) anterior = quadroDoIntervalo(i, termos.length, tempo.duracao);
    else if (j !== null) anterior = palavras[j].inicio;
    return { texto: termo, inicio: Math.round(Math.min(limite, Math.max(0, anterior))) };
  });
}
