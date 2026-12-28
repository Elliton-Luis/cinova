// Ficha de um item do acervo: o que o agente lê em texto, sem abrir a imagem nem ouvir a faixa.
import type { ItemAcervo } from './acervo.ts';

export type FichaDoAcervo = {
  titulo?: string;
  autor?: string;
  ano?: string;
  ideias?: string[];
  clima?: string[];
  foco?: string; // "x,y", de 0 a 1
  largura?: number;
  altura?: number;
  lufs?: number;
  duracao_s?: number;
};

type CampoDaFicha = keyof FichaDoAcervo;

const CAMPOS_DA_FICHA: Partial<Record<ItemAcervo['tipo'], readonly CampoDaFicha[]>> = {
  imagem: ['titulo', 'autor', 'ano', 'ideias', 'clima', 'foco', 'largura', 'altura'],
  musica: ['titulo', 'autor', 'clima', 'lufs', 'duracao_s'],
};

const MAXIMO_DE_TERMOS: Partial<Record<CampoDaFicha, number>> = { ideias: 4, clima: 3 };
// O índice vai para o Git: caminho ou nome de arquivo não entra na ficha.
// Barra solta é de título ("Adam / Eve", "input/output"): só conta o que tem forma de caminho.
const PARECE_ARQUIVO = [
  /\.(jpe?g|png|webp|gif|bmp|tiff?|hei[cf]|avif|svg|raw|cr2|nef|dng|psd|mp[34]|wav|m4a|ogg|flac|aac|opus|wma|mov|mkv|avi|webm|pdf|txt|docx?|zip)(?![\p{L}\p{N}])/iu,
  /\\/,
  /(^|\s)[a-z]:[^\s]/i, // C:\foto, C:foto
  /(^|\s)(~|\.{1,2})?\/[^\s/]/, // /home/x, ./x, ~/x
  /(^|\s)(originais|projetos|assets|usuario)\/[^\s]/i,
  /(^|\s)input\/(?!output(\s|$))[^\s]/i,
  /\S_\S*\/\S|\S\/\S*_\S/, // fotos/IMG_2041
  /(?=\S*\p{L})[^\s/]+\/[^\s/]+\/[^\s/]/u, // Users/ana/foto
];

export const descreverCampos = (): string =>
  Object.entries(CAMPOS_DA_FICHA).map(([tipo, campos]) => `${tipo}: ${campos.join(', ')}`).join(' | ');

function lerTermos(campo: CampoDaFicha, texto: string, maximo: number): string[] {
  const termos = texto.split(',').map((t) => t.trim()).filter(Boolean);
  if (termos.length < 1 || termos.length > maximo) {
    throw new Error(`"${campo}" aceita de 1 a ${maximo} termos, separados por vírgula.`);
  }
  return termos;
}

function lerFoco(texto: string): string {
  const partes = texto.split(',').map((p) => p.trim());
  const valido = partes.length === 2 && partes.every((p) => /^\d*\.?\d+$/.test(p) && Number(p) <= 1);
  if (!valido) throw new Error('"foco" deve ser "x,y", com números de 0 a 1.');
  return partes.map(Number).join(',');
}

function lerNumero(campo: CampoDaFicha, texto: string): number {
  const numero = Number(texto);
  // Só o volume em LUFS é negativo; as outras medidas são maiores que zero.
  const valido = Number.isFinite(numero) && (campo === 'lufs' || numero > 0);
  if (!valido) throw new Error(`"${campo}" precisa de um número válido.`);
  return numero;
}

/** O valor pronto para gravar. Campo desconhecido ou valor fora da regra é erro. */
export function lerCampoDaFicha(tipo: ItemAcervo['tipo'], campo: string, bruto: string): Partial<FichaDoAcervo> {
  const conhecido = CAMPOS_DA_FICHA[tipo]?.find((c) => c === campo);
  if (!conhecido) throw new Error(`Campo desconhecido: "${campo}". Campos da ficha: ${descreverCampos()}.`);
  const texto = bruto.trim();
  if (!texto) throw new Error(`"${conhecido}" está vazio.`);
  if (PARECE_ARQUIVO.some((forma) => forma.test(texto))) throw new Error(`"${conhecido}" não aceita nome nem caminho de arquivo.`);
  const maximo = MAXIMO_DE_TERMOS[conhecido];
  if (maximo) return { [conhecido]: lerTermos(conhecido, texto, maximo) };
  if (conhecido === 'foco') return { foco: lerFoco(texto) };
  if (['largura', 'altura', 'lufs', 'duracao_s'].includes(conhecido)) return { [conhecido]: lerNumero(conhecido, texto) };
  return { [conhecido]: texto };
}

const MAIOR_TERMO_EXATO = 3;
const semAcento = (texto: string): string => texto.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

// "_" separa palavras: a tag "avarento_bosch" tem duas.
const separarPalavras = (texto: string): string[] => semAcento(texto).split(/[^\p{L}\p{N}]+/u).filter(Boolean);

// Termo curto como começo acharia demais: "fé" não é "festa".
const casaComPalavra = (termo: string, palavra: string): boolean =>
  termo.length <= MAIOR_TERMO_EXATO ? palavra === termo : palavra.startsWith(termo);

/** Cada termo da busca casa com uma palavra de título, autor, ideias, clima ou tags. */
export function combinaComBusca(item: ItemAcervo, busca: string): boolean {
  const { titulo, autor, ideias = [], clima = [] } = item.ficha ?? {};
  const palavras = separarPalavras([titulo, autor, ...ideias, ...clima, ...(item.tags ?? [])].join(' '));
  return separarPalavras(busca).every((termo) => palavras.some((palavra) => casaComPalavra(termo, palavra)));
}
