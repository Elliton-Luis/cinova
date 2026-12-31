import { pathToFileURL } from 'node:url';
import { RAIZ } from '../../engine/caminhos.ts';
import type { ErroDaFerramenta } from './tipos.ts';

const CODIGO_DO_SISTEMA = /^E[A-Z0-9_]+$/;
// A pilha mostra um módulo como endereço `file:` ou como caminho do disco.
const INICIOS_DO_REPOSITORIO = [`${pathToFileURL(RAIZ).href}/`, `${RAIZ.replaceAll('\\', '/')}/`];
const CAMINHO_COM_LINHA = /^[\w./-]+:\d+:\d+/;
const MAXIMO_DE_LOCAIS = 3;

export const CODIGO_DE_FALHA_INTERNA = 'falha_interna';

function criarFalhaInterna(motivo: string, comoCorrigir: string): ErroDaFerramenta {
  return { codigo: CODIGO_DE_FALHA_INTERNA, motivo, como_corrigir: comoCorrigir };
}

export function descreverFalhaSemMotivo(falha: unknown): ErroDaFerramenta {
  const tipo = falha instanceof Error ? falha.constructor.name : typeof falha;
  return criarFalhaInterna(
    `A ferramenta falhou sem motivo previsto (${tipo}).`,
    'Execute de novo. Se a falha continuar, avise quem mantém a ferramenta.',
  );
}

function lerLocal(linha: string): string | undefined {
  const inicio = INICIOS_DO_REPOSITORIO.find((i) => linha.includes(i));
  if (!inicio) return undefined;
  return CAMINHO_COM_LINHA.exec(linha.slice(linha.indexOf(inicio) + inicio.length))?.[0];
}

// A mensagem do erro pode ter segredo e várias linhas: ela sai da pilha antes do filtro.
function listarLocais(falha: unknown): string[] {
  if (!(falha instanceof Error) || !falha.stack) return [];
  const inicio = falha.message ? falha.stack.indexOf(falha.message) : -1;
  const semMensagem = inicio < 0 ? falha.stack : falha.stack.slice(inicio + falha.message.length);
  return semMensagem
    .split('\n')
    .map((linha) => linha.trim().replaceAll('\\', '/'))
    .filter((linha) => linha.startsWith('at ') && !linha.includes('node_modules'))
    .flatMap((linha) => lerLocal(linha) ?? [])
    .slice(0, MAXIMO_DE_LOCAIS);
}

export function montarLinhaDeFalha(falha: unknown): string {
  const codigo = (falha as { code?: unknown } | null | undefined)?.code;
  const doSistema = typeof codigo === 'string' && CODIGO_DO_SISTEMA.test(codigo) ? ` ${codigo}` : '';
  const locais = listarLocais(falha);
  const onde = locais.length ? ` em ${locais.join(', ')}` : '';
  return `${CODIGO_DE_FALHA_INTERNA}${doSistema}${onde}\n`;
}
