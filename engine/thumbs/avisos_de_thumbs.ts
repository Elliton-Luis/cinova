import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import { separarProjetos } from '../ciclo/orquestrador.ts';
import type { ManifestoProjeto } from '../contratos.ts';
import { lerThumbs } from './ler_thumbs.ts';
import type { OpcaoDeThumb } from './tipos.ts';
import { lerTexto, TOTAL_DE_OPCOES } from './validar_thumbs.ts';

export const NOME_DO_ARQUIVO = 'thumbs.txt';
const PROJETOS_COMPARADOS = 2;

const estiloDaPrimeira = (opcoes: OpcaoDeThumb[]): string | undefined => opcoes.find((o) => o.numero === 1)?.estilo;

const normalizar = (frase: string): string =>
  frase.toLocaleLowerCase('pt-BR').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();

// Um thumbs.txt antigo com erro não impede as thumbs de outro projeto.
function estiloDoProjeto(projeto: ManifestoProjeto): string | undefined {
  const arquivo = path.join(RAIZ_DADOS, projeto.caminhos.pasta_projeto, NOME_DO_ARQUIVO);
  if (!existsSync(arquivo)) return undefined;
  try {
    return estiloDaPrimeira(lerThumbs(readFileSync(arquivo, 'utf-8')));
  } catch {
    return undefined;
  }
}

function listarEstilosAnteriores(atual: ManifestoProjeto): string[] {
  return separarProjetos()
    .projetos.filter((p) => p.caminhos.pasta_projeto !== atual.caminhos.pasta_projeto && p.criado_em <= atual.criado_em)
    .sort((a, b) => b.criado_em.localeCompare(a.criado_em))
    .map(estiloDoProjeto)
    .filter((estilo) => estilo !== undefined)
    .slice(0, PROJETOS_COMPARADOS);
}

function repeteOTitulo(opcao: OpcaoDeThumb, titulo: string): boolean {
  const textos = ['chapeu', 'texto', 'risco', 'resposta', 'frase'].map((c) => lerTexto(opcao, c)).filter(Boolean);
  return [...textos, textos.join(' ')].some((t) => normalizar(t) === normalizar(titulo));
}

export function avisarSobreThumbs(opcoes: OpcaoDeThumb[], projeto?: ManifestoProjeto): string[] {
  const avisos: string[] = [];
  if (opcoes.length < TOTAL_DE_OPCOES) avisos.push(`menos de ${TOTAL_DE_OPCOES} opções: escreva ${TOTAL_DE_OPCOES}`);
  const estilos = opcoes.map((o) => o.estilo);
  const repetidos = [...new Set(estilos.filter((e, i) => estilos.indexOf(e) !== i))];
  for (const estilo of repetidos) avisos.push(`duas opções usam o estilo "${estilo}": varie os estilos`);
  for (const opcao of opcoes.filter((o) => o.estilo === 'cruza' && lerTexto(o, 'lado'))) {
    avisos.push(`opção ${opcao.numero}: o estilo cruza é centrado, e lado não muda nada`);
  }
  if (!projeto) return avisos;
  const primeiro = estiloDaPrimeira(opcoes);
  const anteriores = listarEstilosAnteriores(projeto);
  if (anteriores.length === PROJETOS_COMPARADOS && anteriores.every((e) => e === primeiro)) {
    avisos.push(`a thumb_1 usa "${primeiro}" como nos dois últimos projetos: troque o estilo`);
  }
  for (const opcao of opcoes) {
    if (repeteOTitulo(opcao, projeto.titulo)) avisos.push(`opção ${opcao.numero}: a frase é igual ao título`);
  }
  return avisos;
}
