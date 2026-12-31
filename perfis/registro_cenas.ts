import type { ComponentType } from 'react';
import type { ConfigLegendaPerfil, FalaTimeline } from '../engine/contratos.ts';
import {
  DocAberturaComp,
  DocCitacaoComp,
  DocDadoComp,
  DocFotoCheiaComp,
  DocFotoTextoComp,
  DocTopicosComp,
} from './_base/cenas_documentario.tsx';
import { LegendaTiraPapel } from './_base/legenda_perfil.tsx';
import type { PropsCena } from './_base/params.ts';
import ensaio_comparacao from './ensaio_escuro/cenas/ensaio_comparacao.tsx';
import ensaio_definicao from './ensaio_escuro/cenas/ensaio_definicao.tsx';
import ensaio_dueto from './ensaio_escuro/cenas/ensaio_dueto.tsx';
import ensaio_encerramento from './ensaio_escuro/cenas/ensaio_encerramento.tsx';
import ensaio_frase from './ensaio_escuro/cenas/ensaio_frase.tsx';
import ensaio_imagem from './ensaio_escuro/cenas/ensaio_imagem.tsx';
import ensaio_imagem_texto from './ensaio_escuro/cenas/ensaio_imagem_texto.tsx';
import ensaio_linha_tempo from './ensaio_escuro/cenas/ensaio_linha_tempo.tsx';
import ensaio_mapa from './ensaio_escuro/cenas/ensaio_mapa.tsx';
import colagem_balanca from './colagem_editorial/cenas/colagem_balanca.tsx';
import colagem_duelo from './colagem_editorial/cenas/colagem_duelo.tsx';
import colagem_jornal from './colagem_editorial/cenas/colagem_jornal.tsx';
import colagem_pilares from './colagem_editorial/cenas/colagem_pilares.tsx';
import colagem_sintese from './colagem_editorial/cenas/colagem_sintese.tsx';
import termostato from './colagem_editorial/cenas/termostato.tsx';
import venda_conversa from './anuncio_venda/cenas/venda_conversa.tsx';
import venda_feed from './anuncio_venda/cenas/venda_feed.tsx';
import venda_gancho from './anuncio_venda/cenas/venda_gancho.tsx';
import venda_oferta from './anuncio_venda/cenas/venda_oferta.tsx';
import explica_acao from './explicativo/cenas/explica_acao.tsx';
import explica_dado from './explicativo/cenas/explica_dado.tsx';
import explica_etapa from './explicativo/cenas/explica_etapa.tsx';
import explica_mapa from './explicativo/cenas/explica_mapa.tsx';
import explica_pergunta from './explicativo/cenas/explica_pergunta.tsx';
import lanca_acao from './lancamento/cenas/lanca_acao.tsx';
import lanca_final from './lancamento/cenas/lanca_final.tsx';
import lanca_gancho from './lancamento/cenas/lanca_gancho.tsx';
import lanca_resultado from './lancamento/cenas/lanca_resultado.tsx';
import lanca_tela from './lancamento/cenas/lanca_tela.tsx';
import obra_antes from './obra_em_etapas/cenas/obra_antes.tsx';
import obra_comparacao from './obra_em_etapas/cenas/obra_comparacao.tsx';
import obra_dados from './obra_em_etapas/cenas/obra_dados.tsx';
import obra_etapa from './obra_em_etapas/cenas/obra_etapa.tsx';
import obra_final from './obra_em_etapas/cenas/obra_final.tsx';
import vivo_definicao from './ensaio_vivo/cenas/vivo_definicao.tsx';
import vivo_quadro from './ensaio_vivo/cenas/vivo_quadro.tsx';
import vivo_troca from './ensaio_vivo/cenas/vivo_troca.tsx';

// Mapa React carregado apenas dentro do bundle Remotion (browser/webpack).
const COMPONENTES_CENAS: Record<string, ComponentType<PropsCena>> = {
  colagem_duelo,
  colagem_jornal,
  colagem_pilares,
  colagem_balanca,
  colagem_sintese,
  termostato,
  doc_abertura: DocAberturaComp,
  doc_citacao: DocCitacaoComp,
  doc_topicos: DocTopicosComp,
  doc_dado: DocDadoComp,
  doc_foto_cheia: DocFotoCheiaComp,
  doc_foto_texto: DocFotoTextoComp,
  ensaio_frase,
  ensaio_comparacao,
  ensaio_imagem_texto,
  ensaio_imagem,
  ensaio_mapa,
  ensaio_linha_tempo,
  ensaio_dueto,
  ensaio_encerramento,
  ensaio_definicao,
  venda_gancho,
  venda_feed,
  venda_conversa,
  venda_oferta,
  explica_acao,
  explica_dado,
  explica_etapa,
  explica_mapa,
  explica_pergunta,
  lanca_acao,
  lanca_final,
  lanca_gancho,
  lanca_resultado,
  lanca_tela,
  obra_antes,
  obra_comparacao,
  obra_dados,
  obra_etapa,
  obra_final,
  vivo_quadro,
  vivo_definicao,
  vivo_troca,
};

export function obterCena(tipo: string): ComponentType<PropsCena> {
  const comp = COMPONENTES_CENAS[tipo];
  if (!comp) {
    throw new Error(`Cena "${tipo}" não registrada em perfis/registro_cenas.ts`);
  }
  return comp;
}

export function obterOverlayLegendaReact(
  modo: ConfigLegendaPerfil['modo'],
): ComponentType<{ falas: FalaTimeline[]; config: ConfigLegendaPerfil }> | null {
  if (modo === 'tira_papel') return LegendaTiraPapel;
  return null;
}
