// Uma linha do plano por cena: o que a tela mostra e quando. Sem disco e sem render.
import type { CenaRoteiro, CenaTimeline, PerfilVideo, RoteiroParsed, TimelineProjeto } from '../contratos.ts';
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import { camposDeImagem, lerImagemDaCena } from '../midia/imagens_das_cenas.ts';
import { lerComeco, selosNaImagem } from './comeco_vazio.ts';

const LETRAS_DO_COMECO_DA_FALA = 60;
// Parâmetros que ligam um efeito de tela; `entrada` e o selo entram à parte.
const PARAMETROS_DE_RECURSO = ['risco', 'marca', 'carimbo', 'destaque', 'foco', 'zoom'];

export type LinhaDoPlano = {
  inicio_s: number;
  duracao_s: number;
  pausa_s?: number;
  cena: string;
  tipo: string;
  fala: string;
  imagem: string;
  texto_grande: string;
  recurso: string;
  vazio_no_comeco_s: number;
};

const cortar = (texto: string): string =>
  texto.length > LETRAS_DO_COMECO_DA_FALA ? `${texto.slice(0, LETRAS_DO_COMECO_DA_FALA - 3)}...` : texto;

function descreverImagem(cena: CenaRoteiro): string {
  const porCampo = camposDeImagem(cena.tipo).map((campo) => {
    const arquivo = lerImagemDaCena(cena, campo);
    if (arquivo) return arquivo.split('/').pop() ?? arquivo;
    const busca = campo === 'imagem' ? cena.busca_imagem : lerImagemDaCena(cena, campo.replace(/imagem$/, 'busca_imagem'));
    return busca ? `busca: ${busca}` : '';
  });
  return porCampo.filter(Boolean).join(', ');
}

const juntarTextoGrande = (cena: CenaRoteiro): string =>
  (METADADOS_CENAS[cena.tipo]?.parametros_do_texto_grande ?? [])
    .map((chave) => String(cena.params[chave] ?? '').trim())
    .filter(Boolean)
    .join(' / ');

function listarRecursos(cena: CenaRoteiro, naTela: CenaTimeline, atraso: number): string {
  const recursos = PARAMETROS_DE_RECURSO.filter((chave) => cena.params[chave] !== undefined && cena.params[chave] !== '');
  const entrada = String(cena.params.entrada ?? 'corte');
  if (entrada !== 'corte') recursos.push(`entrada=${entrada}`);
  for (const selo of selosNaImagem(naTela, atraso)) recursos.push(`selo ${selo.imagem.split('/').pop()}`);
  return recursos.join(', ');
}

export function montarLinhasDoPlano(roteiro: RoteiroParsed, timeline: TimelineProjeto): LinhaDoPlano[] {
  const { fps } = timeline.formato;
  return roteiro.cenas.map((cena, i) => {
    const naTela = timeline.cenas[i];
    return {
      inicio_s: naTela.inicio / fps,
      duracao_s: naTela.duracao / fps,
      ...(cena.pausa ? { pausa_s: cena.pausa } : {}),
      cena: cena.id,
      tipo: cena.tipo,
      fala: cortar(cena.falas.map((f) => f.texto).join(' ').trim()),
      imagem: descreverImagem(cena),
      texto_grande: juntarTextoGrande(cena),
      recurso: listarRecursos(cena, naTela, lerComeco(timeline, i).atraso),
      vazio_no_comeco_s: lerComeco(timeline, i).vazio / fps,
    };
  });
}

export function listarAvisosDeRitmo(linhas: LinhaDoPlano[], ritmo: PerfilVideo['ritmo']): string[] {
  if (!ritmo) return [];
  return linhas
    .filter((l) => l.duracao_s < ritmo.min_s || l.duracao_s - (l.pausa_s ?? 0) > ritmo.max_s)
    .map((l) => `Cena "${l.cena}": ${l.duracao_s.toFixed(1)} s, fora de ${ritmo.min_s} a ${ritmo.max_s} s.`);
}
