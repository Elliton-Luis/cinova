import type { Resposta, Saidas } from './tipos.ts';
import { FLAG_DE_JSON } from './validar_entrada.ts';

const ehObjeto = (valor: unknown): valor is object => typeof valor === 'object' && valor !== null;

export function listarCampos(valor: unknown, caminho = ''): string[] {
  if (!ehObjeto(valor)) return [`${caminho}: ${String(valor)}`];
  const campos = Object.entries(valor);
  if (!campos.length) return caminho ? [`${caminho}: ${Array.isArray(valor) ? '[]' : '{}'}`] : [];
  if (Array.isArray(valor) && !valor.some(ehObjeto)) return [`${caminho}: ${valor.map(String).join(', ')}`];
  return campos.flatMap(([chave, item]) => listarCampos(item, caminho ? `${caminho}.${chave}` : chave));
}

function escreverEmTexto(resposta: Resposta, linhasDoResultado?: string[]): string {
  const linhas = resposta.ok
    ? [
        `ok: ${resposta.ferramenta}`,
        ...(linhasDoResultado ?? listarCampos(resposta.resultado)),
        ...resposta.avisos.map((aviso) => `aviso: ${aviso}`),
        ...(resposta.proximo ? [`proximo: ${resposta.proximo}`] : []),
      ]
    : resposta.erros.map((e) => `erro ${e.codigo}: ${e.motivo} Como corrigir: ${e.como_corrigir}`);
  return linhas.join('\n');
}

export function escreverResposta(
  resposta: Resposta,
  args: string[],
  saidas: Saidas,
  linhasDoResultado?: string[],
): void {
  const emJson = args.includes(FLAG_DE_JSON);
  saidas.stdout(`${emJson ? JSON.stringify(resposta) : escreverEmTexto(resposta, linhasDoResultado)}\n`);
}
