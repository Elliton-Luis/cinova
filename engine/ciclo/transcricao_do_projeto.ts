// Acha a transcrição da fala e transforma a comparação com o roteiro em erros, avisos e itens de qualidade.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_PROJETOS, RAIZ_DADOS } from '../caminhos.ts';
import type { ItemVerificacaoQualidade, RoteiroParsed } from '../contratos.ts';
import { compararFalaComRoteiro, descreverDiferenca } from '../roteiro/fala_e_roteiro.ts';
import { estaDentro } from './manifesto_seguro.ts';

export const COPIA_DA_TRANSCRICAO = 'originais/transcricao.txt';
const TRANSCRICAO_PADRAO = path.join('material', 'transcricao.txt');
export const FALA_NAO_CONFERIDA = 'Fala × roteiro: não conferido (sem transcrição)';

const lerSeExistir = (arquivo: string): string | undefined =>
  existsSync(arquivo) ? readFileSync(arquivo, 'utf-8') : undefined;

export function gravarTranscricao(pasta: string, texto: string): void {
  const destino = path.join(pasta, COPIA_DA_TRANSCRICAO);
  mkdirSync(path.dirname(destino), { recursive: true });
  writeFileSync(destino, texto, 'utf-8');
}

// Para `criar` e `validar`: o arquivo pedido tem de existir; o padrão é opcional.
export function lerTranscricaoPedida(opcao: string | boolean | undefined): string | undefined {
  if (opcao === undefined) return lerSeExistir(path.join(RAIZ_DADOS, TRANSCRICAO_PADRAO));
  if (typeof opcao !== 'string' || !existsSync(opcao)) {
    throw new Error('Transcrição não encontrada. Use --transcricao=<arquivo>.');
  }
  return readFileSync(opcao, 'utf-8');
}

export const lerTranscricaoDoProjeto = (pasta: string): string | undefined =>
  lerSeExistir(path.join(pasta, COPIA_DA_TRANSCRICAO));

// Para `validar`: num projeto, o `material/` da raiz pode ser a fala de outro vídeo.
export function lerTranscricaoDoRoteiro(
  opcao: string | boolean | undefined,
  pastaDoRoteiro: string,
): { texto?: string; projetoSemCopia: boolean } {
  const copia = opcao === undefined ? lerTranscricaoDoProjeto(pastaDoRoteiro) : undefined;
  if (copia !== undefined) return { texto: copia, projetoSemCopia: false };
  if (opcao === undefined && estaDentro(DIR_PROJETOS, pastaDoRoteiro)) return { projetoSemCopia: true };
  return { texto: lerTranscricaoPedida(opcao), projetoSemCopia: false };
}

// Vídeo sem fala é o roteiro sem nenhuma fala, seja qual for o modo de voz.
export const temFala = (roteiro: RoteiroParsed): boolean => roteiro.cenas.some((c) => c.falas.length > 0);

export function conferirFala(
  roteiro: RoteiroParsed,
  transcricao: string | undefined,
  idioma: string,
): { erros: string[]; avisos: string[] } {
  const diferencas = transcricao?.trim() && temFala(roteiro) ? compararFalaComRoteiro(transcricao, roteiro.cenas, idioma) : [];
  const listar = (gravidade: 'erro' | 'aviso'): string[] =>
    diferencas.filter((d) => d.gravidade === gravidade).map(descreverDiferenca);
  return { erros: listar('erro'), avisos: listar('aviso') };
}

export function listarItensDaFala(
  roteiro: RoteiroParsed,
  transcricao: string | undefined,
  idioma: string,
): ItemVerificacaoQualidade[] {
  const item = (status: ItemVerificacaoQualidade['status'], mensagem: string): ItemVerificacaoQualidade => ({
    codigo: 'fala_roteiro',
    categoria: 'roteiro',
    status,
    mensagem,
  });
  if (!temFala(roteiro)) return [];
  if (!transcricao?.trim()) return [item('aviso', FALA_NAO_CONFERIDA)];
  const { erros, avisos } = conferirFala(roteiro, transcricao, idioma);
  const itens = [...erros.map((m) => item('falha', m)), ...avisos.map((m) => item('aviso', m))];
  return itens.length ? itens : [item('ok', 'Fala × roteiro: sem diferenças.')];
}
