// Quando cada coisa acontece nas cenas vivas. A cena desenha e o som toca nos mesmos quadros.
import { ultimaEntradaParaLer } from '../../engine/roteiro/tempo_de_leitura.ts';
import { calcularEntradaDaFrase, quadroMandado, type PalavraDaCena, type TempoDaCena } from '../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../_base/leitura_de_params.ts';
import { lerEfeito } from './efeitos/registro.ts';
import type { Efeito } from './efeitos/tipos.ts';

type Params = Record<string, unknown>;

const FRACAO_DO_EFEITO = 0.6;
const FRACAO_DA_AUREOLA = 0.55;
const FRACAO_DO_TITULO_FINAL = 0.65;
const RISCO_DEPOIS_DO_TITULO_S = 1.2;
const DURACAO_DO_GOLPE_S = 1;
const ENTRADA_DO_CHAPEU_S = 0.3;
const COMECO_DO_EFEITO_S = 0.4;
const SOBRA_DO_EFEITO_PRONTO_S = 0.5;
const QUADROS_DO_CHAPEU_ANTES = 8;

// A pausa vem depois da fala: o que acontece na cena é contado sobre a fala.
const fimDaFala = (palavras: PalavraDaCena[], { duracao }: TempoDaCena): number =>
  Math.min(duracao, Math.round(palavras.at(-1)?.fim ?? duracao));

const mandadoOu = (p: Params, chave: string, palavras: PalavraDaCena[], padrao: number): number =>
  quadroMandado(txt(p, `quando_${chave}`), palavras) ?? Math.round(padrao);

function entradaDoTexto(p: Params, chave: string, palavras: PalavraDaCena[], tempo: TempoDaCena): number {
  const naFala = calcularEntradaDaFrase(txt(p, chave), palavras, tempo)[0]?.inicio ?? 0;
  return mandadoOu(p, chave, palavras, Math.min(naFala, ultimaEntradaParaLer(txt(p, chave), tempo)));
}

// Efeito desenhado: começa cedo, deixa o tempo mínimo e acaba antes do fim da cena.
function temposDoDesenho(p: Params, efeito: Efeito, palavras: PalavraDaCena[], { duracao, fps }: TempoDaCena) {
  const ultimo = Math.max(1, duracao - Math.round(SOBRA_DO_EFEITO_PRONTO_S * fps));
  const tarde = Math.max(0, ultimo - Math.round((efeito.segundos_minimos - SOBRA_DO_EFEITO_PRONTO_S) * fps));
  const inicio = Math.min(tarde, mandadoOu(p, 'efeito', palavras, COMECO_DO_EFEITO_S * fps));
  return { inicio, fim: Math.min(ultimo, inicio + Math.round(efeito.segundos_ideais * fps)) };
}

// Quebra e chão que cai são um golpe: saem no meio da fala.
function temposDoGolpe(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const limite = Math.max(1, tempo.duracao - Math.round((DURACAO_DO_GOLPE_S + SOBRA_DO_EFEITO_PRONTO_S) * tempo.fps));
  const inicio = Math.min(limite, Math.max(1, mandadoOu(p, 'efeito', palavras, fimDaFala(palavras, tempo) * FRACAO_DO_EFEITO)));
  return { inicio, fim: inicio + Math.round(DURACAO_DO_GOLPE_S * tempo.fps) };
}

// Quanto a cena precisa durar depois da palavra de `quando_efeito`; com menos, o efeito é adiantado.
export function segundosAposAPalavra(p: Params): number {
  const efeito = lerEfeito(p);
  if (!efeito) return 0;
  return efeito.montar ? efeito.segundos_minimos : DURACAO_DO_GOLPE_S + SOBRA_DO_EFEITO_PRONTO_S;
}

export function temposDoQuadro(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const escolhido = lerEfeito(p);
  const janela = !escolhido ? null : escolhido.montar ? temposDoDesenho(p, escolhido, palavras, tempo) : temposDoGolpe(p, palavras, tempo);
  const efeito = janela?.inicio ?? null;
  const titulo = entradaDoTexto(p, 'titulo', palavras, tempo);
  const risco = mandadoOu(p, 'risco', palavras, efeito ?? titulo + RISCO_DEPOIS_DO_TITULO_S * tempo.fps);
  return { chapeu: Math.round(ENTRADA_DO_CHAPEU_S * tempo.fps), titulo, efeito, fimDoEfeito: janela?.fim ?? null, risco: Math.max(titulo, risco) };
}

export function temposDaDefinicaoViva(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const termo = entradaDoTexto(p, 'termo', palavras, tempo);
  // O chapéu e a sombra entram junto do termo: antes disso, a obra fica inteira à vista.
  return { chapeu: Math.max(Math.round(ENTRADA_DO_CHAPEU_S * tempo.fps), termo - QUADROS_DO_CHAPEU_ANTES), termo };
}

export function temposDaTroca(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena) {
  const fala = fimDaFala(palavras, tempo);
  const tituloFinal = mandadoOu(p, 'titulo_final', palavras, fala * FRACAO_DO_TITULO_FINAL);
  return {
    titulo: entradaDoTexto(p, 'titulo', palavras, tempo),
    aureola: mandadoOu(p, 'aureola', palavras, fala * FRACAO_DA_AUREOLA),
    tituloFinal,
  };
}
