// Quando cada elemento das cenas do ensaio entra. A cena desenha e o som toca nos mesmos quadros.
import {
  normalizarPalavra,
  quadroMandado,
  type PalavraDaCena,
  type TempoDaCena,
} from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { ultimaEntradaParaLer } from '../../../engine/roteiro/tempo_de_leitura.ts';
import { txt } from '../../_base/leitura_de_params.ts';
import { calcularEntradas, elemento, juntarChapeu, juntarChapeuAosTextos, manterTituloAntes, termoOuSignificado } from './calculo_das_entradas.ts';
import { temPalavrasDoDestaque } from './destaque.ts';
import { lerEventos, lerQuandoDaLista, lerRamos } from './parametros.ts';
import { calcularQuadroDaResposta, lerRisco, temposDasPalavras } from './tempos_da_frase.ts';
import { temTextoAoLadoDaObra } from './textos_da_imagem.ts';

export { calcularEntradas };
export const ATRASO_DO_ITEM_DO_MAPA = 5; // quadros entre os itens de um ramo
export const ATRASO_DO_SIGNIFICADO = 6;

type Params = Record<string, unknown>;

const PRAZO_ANTES_DO_FIM_S = 0.7;

export function temposDaFrase(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  // A frase grande cuida do próprio começo.
  const [emChapeu, emTermo] = calcularEntradas([elemento(p, 'chapeu', true), termoOuSignificado(p)], palavras, tempo, false);
  const frase = temposDasPalavras(p, palavras, tempo);
  const semObra = !txt(p, 'imagem').trim();
  return {
    emChapeu: semObra && txt(p, 'chapeu').trim() ? juntarChapeu(emChapeu, frase.slice(0, 1).map((w) => w.inicio), tempo) : emChapeu,
    emTermo,
    frase,
    emResposta: calcularQuadroDaResposta(p, frase, palavras, tempo),
    risco: lerRisco(p, frase, palavras, tempo),
  };
}

export function temposDaComparacao(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const chaves = ['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo'];
  // O primeiro título entra com a cena, para a tela não começar vazia.
  const calculadas = calcularEntradas(chaves.map((k, i) => elemento(p, k, i === 0)), palavras, tempo);
  const entradas = [0, 2].reduce((atual, i) => {
    const [titulo, texto] = [txt(p, chaves[i]), txt(p, chaves[i + 1])];
    return titulo && texto ? manterTituloAntes(atual, { titulo: i, apoio: i + 1, chave: chaves[i], texto }, p, palavras, tempo) : atual;
  }, calculadas);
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
  const depois = (quadro: number, segundos: number, chave: string) =>
    Math.min(limite, ultimaEntradaParaLer(txt(p, chave), tempo), Math.max(quadro, (cresce ?? 0) + Math.round(segundos * fps)));
  // Os textos dos lados somem quando a imagem cresce: precisam ser lidos antes.
  const doLado = (quadro: number, chave: string) =>
    cresce === null ? quadro : Math.min(quadro, ultimaEntradaParaLer(txt(p, chave), tempo, cresce));
  const emDoDireito = doLado(emDirTexto, 'dir_texto');
  const emDireita = txt(p, 'dir_texto') ? emDoDireito : Math.round(duracao * 0.3);
  const noTitulo = depois(emTitulo, 1.2, 'final_titulo');
  const noTexto = depois(emTexto, 1.9, 'final_texto');
  const doFinal = { titulo: 0, apoio: 1, chave: 'final_titulo', texto: txt(p, 'final_texto') };
  const [titulo, texto] = txt(p, 'final_titulo') && doFinal.texto ? manterTituloAntes([noTitulo, noTexto], doFinal, p, palavras, tempo) : [noTitulo, noTexto];
  return {
    emEsquerda,
    emEsqTexto: doLado(emEsqTexto, 'esq_texto'),
    emDireita,
    emDirTexto: emDoDireito,
    cresce,
    emTitulo: titulo,
    emTexto: texto,
  };
}

export function destaqueSolto(p: Params): string {
  const destaque = txt(p, 'destaque');
  return destaque && !temPalavrasDoDestaque(`${txt(p, 'titulo')} ${txt(p, 'texto')}`, destaque) ? destaque : '';
}

// Entra com o título, ou na palavra pedida, sempre a tempo de ser lido.
export function entradaDoDestaqueSolto(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena, emTitulo: number): number {
  const pedido = quadroMandado(txt(p, 'quando_destaque'), palavras) ?? emTitulo;
  const solto = destaqueSolto(p);
  return solto ? Math.min(pedido, ultimaEntradaParaLer(solto, tempo)) : pedido;
}

// Ordem: imagem, chapéu, título, texto, faixa, termo, carimbo.
export function entradasDaImagem(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  // Sem título, a faixa é o título; sem imagem, ela é o que a tela mostra no começo.
  const faixaAbre = !txt(p, 'titulo') && !txt(p, 'imagem');
  const calculadas = calcularEntradas(
    [
      ...['imagem', 'chapeu', 'titulo'].map((k) => elemento(p, k, true)),
      elemento(p, 'texto'), elemento(p, 'faixa', faixaAbre), termoOuSignificado(p), elemento(p, 'carimbo'),
    ],
    palavras,
    tempo,
  );
  // Sem `titulo`, a faixa é o título; sem `texto`, ela é o apoio.
  const titulo = txt(p, 'titulo') ? 2 : 4;
  const apoio = txt(p, 'texto') ? 3 : titulo === 2 && txt(p, 'faixa') ? 4 : titulo;
  const nomes = ['imagem', 'chapeu', 'titulo', 'texto', 'faixa'];
  const par = { titulo, apoio, chave: nomes[titulo], texto: txt(p, nomes[apoio]) };
  const entradas = apoio !== titulo ? manterTituloAntes(calculadas, par, p, palavras, tempo) : calculadas;
  if (txt(p, 'imagem').trim() && !temTextoAoLadoDaObra(p)) return entradas;
  // '' marca o chapéu; a obra não é texto.
  return juntarChapeuAosTextos(p, ['-', '', 'titulo', 'texto', 'faixa', 'termo significado', 'carimbo'], entradas, tempo);
}

// Ordem: imagem, chapéu, título, texto, termo, marca, carimbo.
export function entradasDaImagemTexto(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const textoAbre = !['imagem', 'chapeu', 'titulo'].some((k) => txt(p, k));
  const marca = txt(p, 'marca').toLowerCase() === 'x' ? 'x' : '';
  const calculadas = calcularEntradas(
    [
      ...['imagem', 'chapeu', 'titulo'].map((k) => elemento(p, k, true)),
      elemento(p, 'texto', textoAbre), termoOuSignificado(p), elemento(p, 'marca', false, marca), elemento(p, 'carimbo'),
    ],
    palavras,
    tempo,
  );
  const par = { titulo: 2, apoio: 3, chave: 'titulo', texto: txt(p, 'texto') };
  const entradas = txt(p, 'titulo') && par.texto ? manterTituloAntes(calculadas, par, p, palavras, tempo) : calculadas;
  return juntarChapeuAosTextos(p, ['-', '', 'titulo', 'texto', 'termo significado', '-', 'carimbo'], entradas, tempo);
}

// Ordem: imagem, chapéu, termo, texto.
export function entradasDaDefinicao(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const semImagem = !txt(p, 'imagem').trim();
  const calculadas = calcularEntradas(
    [
      elemento(p, 'imagem', true),
      elemento(p, 'chapeu', true),
      { ...elemento(p, 'termo', semImagem), lidos: ['termo', 'origem', 'significado'].map((k) => txt(p, k)) },
      elemento(p, 'texto'),
    ],
    palavras,
    tempo,
  );
  // O significado sobe depois do termo: o quadro dos dois entra a tempo de ele ser lido.
  const significado = txt(p, 'significado');
  const doSignificado = significado ? ultimaEntradaParaLer(significado, tempo) - ATRASO_DO_SIGNIFICADO : Infinity;
  const comSignificado = calculadas.map((em, i) => (i === 2 ? Math.max(0, Math.min(em, doSignificado)) : em));
  const par = { titulo: 2, apoio: 3, chave: 'termo', texto: txt(p, 'texto') };
  const entradas = par.texto && (txt(p, 'termo') || significado) ? manterTituloAntes(comSignificado, par, p, palavras, tempo) : comSignificado;
  return juntarChapeuAosTextos(p, ['-', '', 'termo origem significado', 'texto'], entradas, tempo);
}

// Ordem: centro, ramos.
export function entradasDoMapa(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const quando = lerQuandoDaLista(txt(p, 'quando_ramos'));
  const ramos = lerRamos(txt(p, 'ramos'));
  const entradas = calcularEntradas(
    [elemento(p, 'centro', true), ...ramos.map((r, i) => ({ texto: r.titulo || r.itens.join(' '), quando: quando[i] }))],
    palavras,
    tempo,
  );
  // Cada item sobe depois do anterior: o ramo entra a tempo de o último ser lido.
  return entradas.map((em, i) => {
    if (!i) return Math.min(em, ultimaEntradaParaLer(txt(p, 'centro'), tempo));
    const { titulo, itens } = ramos[i - 1];
    const prazos = [titulo, ...itens].map((t, k) => ultimaEntradaParaLer(t, tempo) - ATRASO_DO_ITEM_DO_MAPA * k);
    return Math.max(0, Math.min(em, ...prazos));
  });
}

// Ordem: título, subtítulo, eventos.
export function entradasDaLinhaDoTempo(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  const quando = lerQuandoDaLista(txt(p, 'quando_eventos'));
  const foiDita = (data: string) => palavras.some((w) => normalizarPalavra(w.texto) === normalizarPalavra(data));
  const calculadas = calcularEntradas(
    [
      elemento(p, 'titulo', true),
      elemento(p, 'subtitulo'),
      // A data é a âncora do evento; sem ela na fala, vale o texto.
      ...lerEventos(txt(p, 'eventos')).map((e, i) => ({ texto: foiDita(e.data) || !e.texto ? e.data : e.texto, quando: quando[i], lidos: [e.data, e.texto] })),
    ],
    palavras,
    tempo,
  );
  const par = { titulo: 0, apoio: 1, chave: 'titulo', texto: txt(p, 'subtitulo') };
  return txt(p, 'titulo') && par.texto ? manterTituloAntes(calculadas, par, p, palavras, tempo) : calculadas;
}

// Ordem: marca, título.
export function entradasDoEncerramento(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): number[] {
  return calcularEntradas([elemento(p, 'imagem', true), elemento(p, 'titulo', true)], palavras, tempo);
}
