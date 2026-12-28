// Quando o vídeo usa o filme antigo e onde ele escorrega. Desenho, hash do segmento e plano leem daqui.
import type { CenaRoteiro, PerfilVideo, RoteiroParsed, TimelineProjeto, TipoTransicao } from '../contratos.ts';
import { lerComeco } from './comeco_vazio.ts';

const VIDEO_LONGO_S = 60;
const TROCAS_MAXIMAS = 4;

// O hash do segmento também lê estas medidas, e o Node o calcula sem o pacote `remotion`.
export const QUADROS_DO_FIM = 20;
export const LUZ_DA_TROCA = [0.5, 0.58, 0.42, 0.3, 0.2, 0.13, 0.08, 0.04, 0.02];
/** Quanto antes da troca a marca de rolo aparece. */
export const antecedenciaDaMarca = (fps: number): number => fps + 2;

function validarForcaDoPerfil({ id, filme_antigo: forca }: PerfilVideo): void {
  if (forca === undefined || (typeof forca === 'number' && forca >= 0 && forca <= 1)) return;
  throw new Error(`perfil.json de "${id}": filme_antigo deve ser um número de 0 a 1`);
}

export function lerForcaDoFilme(roteiro: RoteiroParsed, perfil: PerfilVideo): number {
  validarForcaDoPerfil(perfil);
  return roteiro.filme_antigo ?? perfil.filme_antigo ?? 0;
}

const pedeTroca = (params: Record<string, unknown>): boolean => params.filme === 'troca';

// Com o filme ligado, a troca entra por corte seco: no `dissolve`, a cena nova ainda não aparece no escorregão.
export const escolherTransicao = (cena: CenaRoteiro, perfil: PerfilVideo, forca: number): TipoTransicao =>
  cena.transicao ?? (forca && pedeTroca(cena.params) ? 'corte' : perfil.transicao_padrao);

export function listarAvisosDoFilmeNoRoteiro(roteiro: RoteiroParsed): string[] {
  return roteiro.cenas.flatMap((c, i) => {
    if (c.params.filme === undefined) return [];
    if (!pedeTroca(c.params)) return [`Cena "${c.id}": filme="${c.params.filme}" não existe. Use filme=troca.`];
    return i === 0 ? [`Cena "${c.id}": filme=troca na primeira cena não faz nada. Ponha numa cena seguinte.`] : [];
  });
}

// Quadro do vídeo em que a imagem troca: a cena anterior segurada atrasa a troca.
export const listarQuadrosDeTroca = (timeline: TimelineProjeto): number[] =>
  timeline.cenas.flatMap((c, i) => (i > 0 && pedeTroca(c.params) ? [c.inicio + lerComeco(timeline, i).atraso] : []));

function avisarQuantidadeDeTrocas(timeline: TimelineProjeto): string[] {
  if (timeline.duracao <= VIDEO_LONGO_S * timeline.formato.fps) return [];
  const trocas = listarQuadrosDeTroca(timeline).length;
  if (trocas === 0) return ['Filme antigo: nenhuma cena tem filme=troca. Ponha filme=troca onde o assunto muda.'];
  if (trocas > TROCAS_MAXIMAS) return [`Filme antigo: ${trocas} cenas têm filme=troca. Use no máximo ${TROCAS_MAXIMAS}.`];
  return [];
}

export function listarAvisosDoFilme(timeline: TimelineProjeto): string[] {
  if (!timeline.filme_antigo) return [];
  const escondidas = timeline.cenas.flatMap((c, i) =>
    i > 0 && pedeTroca(c.params) && c.transicao !== 'corte'
      ? [`Cena "${c.id}": com a transição "${c.transicao}", o escorregão de filme=troca quase não aparece. Use corte.`]
      : [],
  );
  return [...avisarQuantidadeDeTrocas(timeline), ...escondidas];
}
