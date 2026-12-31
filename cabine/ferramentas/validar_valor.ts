import { existsSync, statSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../../engine/caminhos.ts';
import type { ErroDaFerramenta, Parametro, ValorDeParametro } from './tipos.ts';

export type ValorLido = { valor: ValorDeParametro } | { erro: ErroDaFerramenta };

const FORMATO_DE_NUMERO = /^-?(\d+(\.\d*)?|\.\d+)$/;
const FORMATO_DE_INTEIRO = /^-?\d+$/;

export function recusarValor(parametro: Parametro, motivo: string, comoCorrigir: string): { erro: ErroDaFerramenta } {
  return {
    erro: { codigo: 'valor_invalido', motivo: `--${parametro.nome}: ${motivo}`, como_corrigir: comoCorrigir },
  };
}

function descreverLimites({ minimo, maximo }: Parametro): string {
  if (minimo !== undefined && maximo !== undefined) return ` de ${minimo} a ${maximo}`;
  if (minimo !== undefined) return ` a partir de ${minimo}`;
  if (maximo !== undefined) return ` até ${maximo}`;
  return '';
}

function lerNumero(parametro: Parametro, texto: string): ValorLido {
  const inteiro = parametro.tipo === 'inteiro';
  const esperado = `Use um número${inteiro ? ' inteiro' : ''}${descreverLimites(parametro)}.`;
  const formato = inteiro ? FORMATO_DE_INTEIRO : FORMATO_DE_NUMERO;
  const numero = Number(texto);
  if (!formato.test(texto) || !Number.isFinite(numero)) {
    return recusarValor(parametro, `"${texto}" não é um número válido.`, esperado);
  }
  const abaixo = parametro.minimo !== undefined && numero < parametro.minimo;
  const acima = parametro.maximo !== undefined && numero > parametro.maximo;
  if (abaixo || acima) return recusarValor(parametro, `${texto} está fora do limite.`, esperado);
  return { valor: numero };
}

function lerOpcao(parametro: Parametro, texto: string): ValorLido {
  const opcoes = parametro.opcoes ?? [];
  if (opcoes.includes(texto)) return { valor: texto };
  const lista = opcoes.join(', ') || 'nenhuma';
  return recusarValor(parametro, `"${texto}" não é uma opção.`, `Opções: ${lista}.`);
}

function lerArquivo(parametro: Parametro, texto: string): ValorLido {
  const candidatos = [path.resolve(texto), path.resolve(RAIZ_DADOS, texto)];
  const achado = candidatos.find((c) => existsSync(c) && statSync(c).isFile());
  if (achado) return { valor: achado };
  return {
    erro: {
      codigo: 'arquivo_nao_encontrado',
      motivo: `--${parametro.nome}: não existe o arquivo "${texto}".`,
      como_corrigir: 'Confira o caminho do arquivo.',
    },
  };
}

function lerSimOuNao(parametro: Parametro, texto: string): ValorLido {
  if (texto === 'sim') return { valor: true };
  if (texto === 'nao') return { valor: false };
  return recusarValor(parametro, `"${texto}" não vale.`, `Use --${parametro.nome} ou --${parametro.nome}=nao.`);
}

// `texto` é undefined quando o pedido traz `--nome` sem `=`.
export function lerValor(parametro: Parametro, texto: string | undefined): ValorLido {
  if (texto === undefined && parametro.tipo === 'sim_nao') return { valor: true };
  if (!texto) return recusarValor(parametro, 'falta o valor.', `Use --${parametro.nome}=valor.`);
  if (parametro.tipo === 'sim_nao') return lerSimOuNao(parametro, texto);
  if (parametro.tipo === 'numero' || parametro.tipo === 'inteiro') return lerNumero(parametro, texto);
  if (parametro.tipo === 'opcao') return lerOpcao(parametro, texto);
  if (parametro.tipo === 'arquivo') return lerArquivo(parametro, texto);
  return { valor: texto };
}
