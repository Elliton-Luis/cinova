// Quando cada elemento das cenas do ensaio entra. A cena desenha e o som toca nos mesmos quadros.
import {
  calcularEntradaDaFrase,
  calcularEntradaDosElementos,
  normalizarPalavra,
  quadroMandado,
  type ElementoDaCena,
  type PalavraDaCena,
  type PalavraDaFrase,
  type TempoDaCena,
} from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../../_base/leitura_de_params.ts';
import { marcarDestaque } from './destaque.ts';

type Params = Record<string, unknown>;

const PAUSA_DA_RESPOSTA_S = 0.8;
const PRAZO_ANTES_DO_FIM_S = 0.7;
const PRAZO_DA_PRIMEIRA_PALAVRA_S = 0.25;

const elemento = (p: Params, chave: string, noComeco = false, texto = txt(p, chave)): ElementoDaCena => ({
  texto,
  quando: txt(p, `quando_${chave}`),
  noComeco,
});

const termoOuSignificado = (p: Params): ElementoDaCena =>
  elemento(p, 'termo', false, txt(p, 'termo') || txt(p, 'significado'));

export function calcularEntradas(elementos: ElementoDaCena[], palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  // Elemento vazio não conta, mesmo sendo do começo. A imagem leva o seu arquivo como texto.
  const semVazios = elementos.map((e) => ({ ...e, noComeco: e.noComeco && e.texto.trim() !== '' }));
  return calcularEntradaDosElementos(semVazios, palavras, tempo);
}

// A resposta vem depois da frase: a palavra dela só vale se for dita depois da última.
function calcularQuadroDaResposta(p: Params, frase: PalavraDaFrase[], palavras: PalavraDaCena[], { duracao, fps }: TempoDaCena): number {
  const fimDaFrase = frase.at(-1)?.inicio ?? 0;
  const primeira = normalizarPalavra(txt(p, 'resposta').split(/\s+/)[0]);
  const dita = palavras.find((w) => w.inicio > fimDaFrase && normalizarPalavra(w.texto) === primeira);
  const quadro = quadroMandado(txt(p, 'quando_resposta'), palavras) ?? dita?.inicio ?? fimDaFrase + Math.round(PAUSA_DA_RESPOSTA_S * fps);
  return Math.max(0, Math.min(duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps), Math.round(quadro)));
}

function lerRisco(p: Params, frase: PalavraDaFrase[], palavras: PalavraDaCena[]) {
  const marcas = marcarDestaque(frase.map((w) => w.texto), txt(p, 'risco'));
  const ultima = marcas.lastIndexOf(true);
  if (ultima < 0) return undefined;
  return { marcas, em: quadroMandado(txt(p, 'quando_risco'), palavras) ?? frase[ultima].inicio };
}

export function temposDaFrase(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const [emChapeu, emTermo] = calcularEntradas([elemento(p, 'chapeu', true), termoOuSignificado(p)], palavras, tempo);
  // Sem obra, a primeira palavra aparece no começo: a tela não fica vazia à espera da fala.
  const prazo = txt(p, 'imagem').trim() ? Infinity : Math.floor(PRAZO_DA_PRIMEIRA_PALAVRA_S * tempo.fps);
  const frase = calcularEntradaDaFrase(txt(p, 'texto'), palavras, tempo).map((w, i) =>
    i ? w : { ...w, inicio: Math.min(w.inicio, prazo) },
  );
  return {
    emChapeu,
    emTermo,
    frase,
    emResposta: calcularQuadroDaResposta(p, frase, palavras, tempo),
    risco: lerRisco(p, frase, palavras),
  };
}

export function temposDaComparacao(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const chaves = ['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo'];
  // O primeiro título entra com a cena, para a tela não começar vazia.
  const entradas = calcularEntradas(chaves.map((k, i) => elemento(p, k, i === 0)), palavras, tempo);
  // Sem `quando_foco`, ou com palavra que não é dita, o foco vem depois dos textos.
  const emFoco = quadroMandado(txt(p, 'quando_foco'), palavras) ?? Math.max(...entradas.slice(0, 4)) + Math.round(tempo.fps * 0.8);
  return { entradas, emFoco: Math.min(tempo.duracao - Math.ceil(tempo.fps * PRAZO_ANTES_DO_FIM_S), emFoco) };
}

// `cresce` é null quando as duas ficam lado a lado até o fim.
export function temposDoDueto(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const { duracao, fps } = tempo;
  const [emEsquerda, emEsqTexto, emDirTexto, emTitulo, emTexto] = calcularEntradas(
    [elemento(p, 'esq_imagem', true), ...['esq_texto', 'dir_texto', 'final_titulo', 'final_texto'].map((k) => elemento(p, k))],
    palavras,
    tempo,
  );
  const cresce = quadroMandado(txt(p, 'quando_cresce'), palavras) ?? (txt(p, 'final_titulo') ? emTitulo : null);
  const limite = duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps);
  const depois = (quadro: number, segundos: number) => Math.min(limite, Math.max(quadro, (cresce ?? 0) + Math.round(segundos * fps)));
  const emDireita = txt(p, 'dir_texto') ? emDirTexto : Math.round(duracao * 0.3);
  return { emEsquerda, emEsqTexto, emDireita, emDirTexto, cresce, emTitulo: depois(emTitulo, 1.2), emTexto: depois(emTexto, 1.9) };
}

// Ordem: imagem, chapéu, título, texto, faixa, termo, carimbo.
export function entradasDaImagem(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  // Sem título, a faixa é o título; sem imagem, ela é o que a tela mostra no começo.
  const faixaAbre = !txt(p, 'titulo') && !txt(p, 'imagem');
  return calcularEntradas(
    [
      ...['imagem', 'chapeu', 'titulo'].map((k) => elemento(p, k, true)),
      elemento(p, 'texto'), elemento(p, 'faixa', faixaAbre), termoOuSignificado(p), elemento(p, 'carimbo'),
    ],
    palavras,
    tempo,
  );
}

// Ordem: imagem, chapéu, título, texto, termo, marca, carimbo.
export function entradasDaImagemTexto(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const textoAbre = !['imagem', 'chapeu', 'titulo'].some((k) => txt(p, k));
  const marca = txt(p, 'marca').toLowerCase() === 'x' ? 'x' : '';
  return calcularEntradas(
    [
      ...['imagem', 'chapeu', 'titulo'].map((k) => elemento(p, k, true)),
      elemento(p, 'texto', textoAbre), termoOuSignificado(p), elemento(p, 'marca', false, marca), elemento(p, 'carimbo'),
    ],
    palavras,
    tempo,
  );
}

// Ordem: imagem, chapéu, termo, texto.
export function entradasDaDefinicao(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const semImagem = !txt(p, 'imagem').trim();
  return calcularEntradas(
    [elemento(p, 'imagem', true), elemento(p, 'chapeu', true), elemento(p, 'termo', semImagem), elemento(p, 'texto')],
    palavras,
    tempo,
  );
}
