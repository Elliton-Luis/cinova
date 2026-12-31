// Cores de um desenho, todas derivadas do tema: trocar as 2 cores do perfil muda tudo.
import type { TemaVisualPerfil } from '../../../../engine/contratos.ts';
import { comCoresValidas, corLegivel, misturar } from '../../../_base/cor.ts';
import deFabrica from '../../perfil.json' with { type: 'json' };

export type Cores = {
  linha: string; escuro: string; fundo: string; neutro: string; neutroEscuro: string; branco: string;
  cor1: string; cor1Escura: string; cor1Clara: string; cor2: string; cor2Escura: string; cor2Clara: string;
  papelao: string; papelaoEscuro: string;
};

// Quanto as nuvens do fundo aparecem: o texto pode passar por cima de uma.
export const OPACIDADE_DAS_NUVENS = 0.45;

// Texto em cor sobre o cenário: a leitura conta com a nuvem atrás dele.
export const corNoCenario = (cor: string, t: TemaVisualPerfil): string =>
  corLegivel(cor, misturar(t.fundo, t.fundo_secundario, OPACIDADE_DAS_NUVENS), t.texto);

export function coresAcesas(tema: TemaVisualPerfil): Cores {
  const t = comCoresValidas(tema, deFabrica.tema);
  const tinta = t.texto;
  const cor1 = t.destaque;
  const cor2 = t.destaque_secundario ?? t.destaque;
  const neutro = t.fundo_secundario;
  const branco = t.superficie;
  const papelao = misturar(cor2, neutro, 0.55);
  return {
    linha: tinta, escuro: tinta, fundo: t.fundo, neutro, neutroEscuro: misturar(neutro, tinta, 0.16), branco,
    cor1, cor1Escura: misturar(cor1, tinta, 0.3), cor1Clara: misturar(cor1, branco, 0.82),
    cor2, cor2Escura: misturar(cor2, tinta, 0.2), cor2Clara: misturar(cor2, branco, 0.72),
    papelao, papelaoEscuro: misturar(papelao, tinta, 0.18),
  };
}

// Estação apagada: só o contorno, sobre o fundo.
export function coresApagadas(t: TemaVisualPerfil): Cores {
  const linha = misturar(t.fundo, t.texto, 0.36);
  const vazio = t.fundo;
  return {
    linha, escuro: vazio, fundo: vazio, neutro: vazio, neutroEscuro: vazio, branco: vazio,
    cor1: vazio, cor1Escura: vazio, cor1Clara: vazio, cor2: vazio, cor2Escura: vazio, cor2Clara: vazio,
    papelao: vazio, papelaoEscuro: vazio,
  };
}
