// Das entradas na fala às entradas na tela: texto lido a tempo, começo sem vazio e chapéu junto do texto.
import {
  calcularEntradaDosElementos,
  quadroMandado,
  type ElementoDaCena,
  type PalavraDaCena,
  type TempoDaCena,
} from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { limiteDoVazio, ultimaEntradaParaLer, VAZIO_TOLERADO_S } from '../../../engine/roteiro/tempo_de_leitura.ts';
import { txt } from '../../_base/leitura_de_params.ts';

type Params = Record<string, unknown>;
// `lidos`: os textos que o elemento mostra. `obra`: é uma imagem. `rotulo`: o chapéu.
export type Elemento = ElementoDaCena & { lidos?: string[]; obra?: boolean; rotulo?: boolean };

const PRAZO_DO_TEXTO_ADIANTADO_S = 0.25;

export const elemento = (p: Params, chave: string, noComeco = false, texto = txt(p, chave)): Elemento => {
  const obra = chave.endsWith('imagem');
  const lidos = obra || chave === 'marca' ? [] : [texto];
  return { texto, quando: txt(p, `quando_${chave}`), noComeco, obra, lidos, rotulo: chave === 'chapeu' };
};

export const termoOuSignificado = (p: Params): Elemento => ({
  ...elemento(p, 'termo', false, txt(p, 'termo') || txt(p, 'significado')),
  lidos: [txt(p, 'termo'), txt(p, 'significado')],
});

// Começo vazio: a obra entra junto com a cena; sem obra, o primeiro texto entra.
function preencherComeco(elementos: Elemento[], entradas: number[], tempo: TempoDaCena): number[] {
  const cheios = entradas.map((_, i) => i).filter((i) => elementos[i].texto.trim());
  // O chapéu sozinho não enche a tela.
  const contam = cheios.filter((i) => !elementos[i].rotulo);
  if (!contam.length || Math.min(...contam.map((i) => entradas[i])) <= limiteDoVazio(tempo)) return entradas;
  const obras = cheios.filter((i) => elementos[i].obra);
  const textos = cheios.filter((i) => !elementos[i].rotulo && elementos[i].lidos?.some(Boolean));
  const primeiro = Math.min(...textos.map((i) => entradas[i]));
  const adiantados = obras.length ? obras : textos.filter((i) => entradas[i] === primeiro);
  const quadro = obras.length ? 0 : Math.floor(PRAZO_DO_TEXTO_ADIANTADO_S * tempo.fps);
  return entradas.map((em, i) => (adiantados.includes(i) ? Math.min(em, quadro) : em));
}

// Todo texto entra a tempo de ser lido, mesmo quando a fala ou o `quando_` pedem mais tarde.
function adiantarParaLer(elementos: Elemento[], entradas: number[], tempo: TempoDaCena): number[] {
  return entradas.map((em, i) => {
    const lidos = (elementos[i].lidos ?? []).filter((t) => t.trim());
    return Math.min(em, ...lidos.map((t) => ultimaEntradaParaLer(t, tempo)));
  });
}

// Texto que demora: o chapéu espera e entra junto com ele.
export function juntarChapeu(chapeu: number, textos: number[], tempo: TempoDaCena): number {
  const primeiro = Math.min(...textos);
  return Number.isFinite(primeiro) && primeiro > VAZIO_TOLERADO_S * tempo.fps ? Math.max(chapeu, primeiro) : chapeu;
}

// Só nas cenas em que o texto tem o seu lugar na tela: sobre obra cheia o chapéu não espera.
export function juntarChapeuAosTextos(p: Params, chaves: string[], entradas: number[], tempo: TempoDaCena): number[] {
  const textos = entradas.filter((_, i) => chaves[i].split(' ').some((k) => txt(p, k).trim()));
  const emChapeu = chaves.indexOf('');
  return entradas.map((em, i) => (i === emChapeu && txt(p, 'chapeu').trim() ? juntarChapeu(em, textos, tempo) : em));
}

type Par = { titulo: number; apoio: number; chave: string; texto: string };

// O apoio nunca entra antes do título. Ele espera o título que o roteiro atrasa; sem tempo de ler os dois, o título vem.
export function manterTituloAntes(entradas: number[], { titulo, apoio, chave, texto }: Par, p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const pedido = quadroMandado(txt(p, `quando_${chave}`), palavras) !== null;
  if (pedido && entradas[titulo] <= ultimaEntradaParaLer(`${txt(p, chave)} ${texto}`, tempo)) {
    return entradas.map((em, i) => (i === apoio ? Math.max(em, entradas[titulo]) : em));
  }
  return entradas.map((em, i) => (i === titulo ? Math.min(em, entradas[apoio]) : em));
}

export function calcularEntradas(elementos: Elemento[], palavras: PalavraDaCena[], tempo: TempoDaCena, preencher = true): number[] {
  // Elemento vazio não conta, mesmo sendo do começo. A imagem leva o seu arquivo como texto.
  const semVazios = elementos.map((e) => ({ ...e, noComeco: e.noComeco && e.texto.trim() !== '' }));
  const naFala = calcularEntradaDosElementos(semVazios, palavras, tempo);
  const lidas = adiantarParaLer(semVazios, naFala, tempo);
  return preencher ? preencherComeco(semVazios, lidas, tempo) : lidas;
}
