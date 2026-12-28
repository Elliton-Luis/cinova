// Quando cada palavra da frase grande entra, e o que espera a frase ficar completa.
import {
  calcularEntradaDaFrase,
  normalizarPalavra,
  quadroMandado,
  type PalavraDaCena,
  type PalavraDaFrase,
  type TempoDaCena,
} from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { limiteDoVazio, SEGURAR_A_CENA_ATE_S, ultimaEntradaParaLer } from '../../../engine/roteiro/tempo_de_leitura.ts';
import { txt } from '../../_base/leitura_de_params.ts';
import { marcarDestaque } from './destaque.ts';

type Params = Record<string, unknown>;

const PRAZO_DA_PRIMEIRA_PALAVRA_S = 0.25;
const ESPERA_MAXIMA_S = 1;
const PASSO_DO_RITMO_S = 0.25;
// Pausa antes da segunda oração: do começo da primeira e, no mínimo, do fim dela.
const SEGUNDA_ORACAO_S = 2.5;
const PAUSA_MINIMA_ENTRE_ORACOES_S = 2;
const FIM_DE_ORACAO = /[.?!]["'”’)]*$/;
const PARTE_DITA_DA_CITACAO = 0.8;
const PAUSA_DA_RESPOSTA_S = 0.8;
const PRAZO_ANTES_DO_FIM_S = 0.7;

// "pra" no lugar de "para" não tira da citação o direito de seguir a fala.
export function ehCitacaoDita(p: Params, palavras: PalavraDaCena[]): boolean {
  if (txt(p, 'citacao') !== 'true') return false;
  const ditas = new Set(palavras.map((w) => normalizarPalavra(w.texto)));
  const escritas = txt(p, 'texto').split(/\s+/).map(normalizarPalavra).filter(Boolean);
  return escritas.length > 0 && escritas.filter((e) => ditas.has(e)).length >= escritas.length * PARTE_DITA_DA_CITACAO;
}

// Sem obra, a frase começa cedo: a tela não fica vazia à espera da fala.
function escolherComeco(p: Params, naFala: number, palavras: PalavraDaCena[], tempo: TempoDaCena): number {
  const mandado = quadroMandado(txt(p, 'quando_texto'), palavras);
  if (txt(p, 'imagem').trim()) return mandado ?? naFala;
  const prazo = Math.floor(PRAZO_DA_PRIMEIRA_PALAVRA_S * tempo.fps);
  if (mandado === null) return Math.min(naFala, prazo);
  const inicio = Math.min(mandado, Math.floor(SEGURAR_A_CENA_ATE_S * tempo.fps));
  return inicio > limiteDoVazio(tempo) ? prazo : inicio;
}

// Quanto a segunda oração espera, além do ritmo, para a tela não parar cedo demais. 0 se não couber.
function calcularPausa(frase: PalavraDaFrase[], quadros: number[], ultimo: number, fps: number): number {
  const corte = frase.findIndex((w) => FIM_DE_ORACAO.test(w.texto)) + 1;
  if (!corte || corte === frase.length) return 0;
  const minimo = quadros[corte - 1] + Math.round(PAUSA_MINIMA_ENTRE_ORACOES_S * fps);
  const pedido = Math.max(quadros[0] + Math.round(SEGUNDA_ORACAO_S * fps), minimo);
  const resto = quadros.at(-1)! - quadros[corte];
  const inicio = [pedido, minimo].find((q) => q + resto <= ultimo);
  return inicio === undefined ? 0 : inicio - quadros[corte];
}

export function temposDasPalavras(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): PalavraDaFrase[] {
  const texto = txt(p, 'texto');
  const naFala = calcularEntradaDaFrase(texto, palavras, tempo);
  if (!naFala.length || ehCitacaoDita(p, palavras)) return naFala;
  const comeco = escolherComeco(p, naFala[0].inicio, palavras, tempo);
  const quadros = [comeco, ...naFala.slice(1).map((w) => w.inicio)];
  const segueAFala = quadros.every((q, i) => !i || (q >= quadros[i - 1] && q - quadros[i - 1] <= ESPERA_MAXIMA_S * tempo.fps));
  const passo = Math.round(PASSO_DO_RITMO_S * tempo.fps);
  const ultimo = ultimaEntradaParaLer(texto, tempo);
  const ritmo = naFala.map((_, i) => comeco + i * passo);
  // O risco espera a frase completa: a pausa o empurraria.
  const pausa = segueAFala || txt(p, 'risco') ? 0 : calcularPausa(naFala, ritmo, ultimo, tempo.fps);
  const segunda = naFala.findIndex((w) => FIM_DE_ORACAO.test(w.texto)) + 1;
  return naFala.map((w, i) => {
    const pedido = segueAFala ? quadros[i] : ritmo[i] + (i >= segunda ? pausa : 0);
    return { ...w, inicio: Math.max(0, Math.min(pedido, ultimo - (naFala.length - 1 - i) * passo)) };
  });
}

// A resposta vem depois da frase: a palavra dela só vale se for dita depois da última.
export function calcularQuadroDaResposta(p: Params, frase: PalavraDaFrase[], palavras: PalavraDaCena[], tempo: TempoDaCena): number {
  const { duracao, fps } = tempo;
  const fimDaFrase = frase.at(-1)?.inicio ?? 0;
  const resposta = txt(p, 'resposta');
  const primeira = normalizarPalavra(resposta.split(/\s+/)[0]);
  const dita = palavras.find((w) => w.inicio > fimDaFrase && normalizarPalavra(w.texto) === primeira);
  const quadro = quadroMandado(txt(p, 'quando_resposta'), palavras) ?? dita?.inicio ?? fimDaFrase + Math.round(PAUSA_DA_RESPOSTA_S * fps);
  const limite = Math.min(duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * fps), resposta ? ultimaEntradaParaLer(resposta, tempo) : Infinity);
  return Math.max(0, fimDaFrase, Math.round(Math.min(limite, quadro)));
}

// Quadro em que a fala diz a última palavra riscada: a frase em ritmo igual já não o guarda.
function acharQuadroDito(p: Params, ultima: number, palavras: PalavraDaCena[], tempo: TempoDaCena): number | undefined {
  const naFala = calcularEntradaDaFrase(txt(p, 'texto'), palavras, tempo)[ultima];
  const alvo = normalizarPalavra(naFala.texto);
  const vezes = palavras.filter((w) => normalizarPalavra(w.texto) === alvo).map((w) => w.inicio);
  if (!vezes.length) return undefined;
  const dito = vezes.includes(naFala.inicio) ? naFala.inicio : vezes[0];
  return Math.min(dito, tempo.duracao - Math.ceil(PRAZO_ANTES_DO_FIM_S * tempo.fps));
}

export function lerRisco(p: Params, frase: PalavraDaFrase[], palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const marcas = marcarDestaque(frase.map((w) => w.texto), txt(p, 'risco'));
  const ultima = marcas.lastIndexOf(true);
  if (ultima < 0) return undefined;
  const fimDaFrase = frase.at(-1)!.inicio;
  const pedido = quadroMandado(txt(p, 'quando_risco'), palavras) ?? acharQuadroDito(p, ultima, palavras, tempo) ?? fimDaFrase;
  return { marcas, em: Math.max(pedido, fimDaFrase) };
}
