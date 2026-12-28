// Leitura dos parâmetros em lista. Item mal escrito aparece só com o que tem.
import { normalizarPalavra } from '../../../engine/roteiro/tempo_dos_elementos.ts';

export type Ramo = { titulo: string; itens: string[] };
export type Evento = { data: string; texto: string };

const MAXIMO_DE_RAMOS = 4;
const MAXIMO_DE_ITENS = 3;
const MAXIMO_DE_EVENTOS = 5;

const separar = (valor: string, separador: RegExp | string): string[] =>
  valor.split(separador).map((s) => s.trim()).filter(Boolean);

export function lerRamos(valor: string): Ramo[] {
  return separar(valor, ';')
    .slice(0, MAXIMO_DE_RAMOS)
    .map((trecho) => {
      const doisPontos = trecho.indexOf(':');
      if (doisPontos < 0) return { titulo: trecho, itens: [] };
      return {
        titulo: trecho.slice(0, doisPontos).trim(),
        itens: separar(trecho.slice(doisPontos + 1), ',').slice(0, MAXIMO_DE_ITENS),
      };
    });
}

export function lerEventos(valor: string): Evento[] {
  return separar(valor, ';')
    .slice(0, MAXIMO_DE_EVENTOS)
    .map((trecho) => {
      const barra = trecho.indexOf('|');
      if (barra >= 0) return { data: trecho.slice(0, barra).trim(), texto: trecho.slice(barra + 1).trim() };
      return /^\d[\d\s–\-/.]*$/.test(trecho) ? { data: trecho, texto: '' } : { data: '', texto: trecho };
    });
}

// A posição conta: "a;;c" deixa o segundo item sem palavra própria.
export const lerQuandoDaLista = (valor: string): string[] => valor.split(';').map((s) => s.trim());

export function estaNoAlerta(valor: string, alerta: string): boolean {
  const procurado = normalizarPalavra(valor);
  return Boolean(procurado) && separar(alerta, /[;,]/).some((a) => normalizarPalavra(a) === procurado);
}
