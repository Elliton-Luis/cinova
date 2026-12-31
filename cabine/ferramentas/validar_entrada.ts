import { acharNomeMaisParecido } from './nome_parecido.ts';
import type { Entrada, ErroDaFerramenta, Ferramenta, Parametro } from './tipos.ts';
import { lerValor, recusarValor, type ValorLido } from './validar_valor.ts';

export const FLAG_DE_JSON = '--json';

export type EntradaValidada = { entrada: Entrada; erros: ErroDaFerramenta[] };

type Pedido = { nome: string; texto: string | undefined };

function separarPedido(argumento: string): Pedido {
  const semTracos = argumento.slice(2);
  const igual = semTracos.indexOf('=');
  if (igual < 0) return { nome: semTracos, texto: undefined };
  return { nome: semTracos.slice(0, igual), texto: semTracos.slice(igual + 1) };
}

function recusarDesconhecido(ferramenta: Ferramenta, argumento: string): ErroDaFerramenta {
  const posicional = !argumento.startsWith('--');
  const nome = posicional ? argumento : separarPedido(argumento).nome;
  const parecido = acharNomeMaisParecido(nome, ferramenta.parametros.map((p) => p.nome));
  const sugestao = parecido ? `O nome mais parecido é --${parecido}.` : 'Não há parâmetros para usar aqui.';
  return {
    codigo: 'parametro_desconhecido',
    motivo: posicional ? `"${argumento}" não tem nome. Não há parâmetro por posição.` : `--${nome} não existe.`,
    como_corrigir: posicional && parecido ? `Use --nome=valor. ${sugestao}` : sugestao,
  };
}

function lerPedidoDoParametro(parametro: Parametro, pedidos: Pedido[]): ValorLido {
  if (pedidos.length > 1) {
    return recusarValor(parametro, 'apareceu mais de uma vez.', `Use --${parametro.nome} uma vez só.`);
  }
  return lerValor(parametro, pedidos[0]!.texto);
}

export function validarEntrada(ferramenta: Ferramenta, args: string[]): EntradaValidada {
  const entrada: Entrada = {};
  const erros: ErroDaFerramenta[] = [];
  const nomes = new Set(ferramenta.parametros.map((p) => p.nome));
  const pedidos: Pedido[] = [];
  for (const argumento of args.filter((a) => a !== FLAG_DE_JSON)) {
    const pedido = argumento.startsWith('--') ? separarPedido(argumento) : undefined;
    if (pedido && nomes.has(pedido.nome)) pedidos.push(pedido);
    else erros.push(recusarDesconhecido(ferramenta, argumento));
  }
  for (const parametro of ferramenta.parametros) {
    const doParametro = pedidos.filter((p) => p.nome === parametro.nome);
    if (doParametro.length) {
      const lido = lerPedidoDoParametro(parametro, doParametro);
      if ('erro' in lido) erros.push(lido.erro);
      else entrada[parametro.nome] = lido.valor;
    } else if (parametro.padrao !== undefined) {
      entrada[parametro.nome] = parametro.padrao;
    } else if (parametro.obrigatorio) {
      erros.push({
        codigo: 'parametro_faltando',
        motivo: `Falta --${parametro.nome}: ${parametro.descricao}`,
        como_corrigir: `Junte --${parametro.nome}=valor. Exemplo: ${ferramenta.exemplo}`,
      });
    }
  }
  return { entrada, erros };
}
