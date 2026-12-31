import { createHash } from 'node:crypto';
import { existsSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { arquivosDeTempoDaCena, caminhoRelativoFonteCena, METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import { DIR_ENGINE, DIR_PERFIS } from '../caminhos.ts';
import type { CenaTimeline, TimelineProjeto } from '../contratos.ts';
import { listarImagensNaTela, localizarImagemDoProjeto } from '../midia/imagens_das_cenas.ts';
import { lerComeco } from '../roteiro/comeco_vazio.ts';
import { antecedenciaDaMarca, listarQuadrosDeTroca, LUZ_DA_TROCA, QUADROS_DO_FIM } from '../roteiro/filme_antigo.ts';
import { resolverMovimentos } from '../roteiro/movimento.ts';
import { listarPalavrasDaCena } from '../roteiro/tempo_dos_elementos.ts';
import { fimDaTira } from '../roteiro/tira_de_legenda.ts';

const VERSAO_DO_HASH = '2d_jpeg100_crf0_v1';

export function assinaturaCodigoBase(): string {
  const arquivos = [
    path.join(DIR_ENGINE, 'contratos.ts'),
    path.join(DIR_ENGINE, 'roteiro/palavras.ts'),
    path.join(DIR_ENGINE, 'roteiro/tira_de_legenda.ts'),
    path.join(DIR_ENGINE, 'video/composicao.tsx'),
    path.join(DIR_ENGINE, 'video/transicoes.tsx'),
    path.join(DIR_ENGINE, 'roteiro/filme_antigo.ts'),
    path.join(DIR_ENGINE, 'video/filme_antigo.tsx'),
    path.join(DIR_ENGINE, 'video/sujeira_do_filme.tsx'),
    path.join(DIR_ENGINE, 'video/defeitos_do_filme.ts'),
    path.join(DIR_PERFIS, 'registro_cenas.ts'),
    path.join(DIR_PERFIS, '_base/params.ts'),
    path.join(DIR_PERFIS, '_base/leitura_de_params.ts'),
    path.join(DIR_PERFIS, '_base/fontes.ts'),
    path.join(DIR_PERFIS, '_base/midia.ts'),
    path.join(DIR_PERFIS, '_base/papel_editorial.tsx'),
    path.join(DIR_PERFIS, '_base/legenda_perfil.tsx'),
  ];
  const h = createHash('sha1');
  for (const arq of arquivos) {
    if (existsSync(arq)) h.update(readFileSync(arq));
  }
  return h.digest('hex').slice(0, 12);
}

// Só entram no hash da cena que usa estes tempos: mudar um não refaz a cena de outro perfil.
const ARQUIVOS_DOS_TEMPOS = ['roteiro/tempo_dos_elementos.ts', 'roteiro/tempo_de_leitura.ts', 'roteiro/comeco_vazio.ts'];

// A posição na lista entra porque define a inclinação da tira.
function falasVisiveisNaCena(tl: TimelineProjeto, c: CenaTimeline) {
  return tl.falas.flatMap((f, posicao) => {
    const fimVisivel = fimDaTira(tl.falas, posicao);
    if (f.inicio >= c.inicio + c.duracao || fimVisivel <= c.inicio) return [];
    const { texto, duracao, palavras, termos } = f;
    return [{ posicao, texto, duracao, palavras, termos, inicio: f.inicio - c.inicio }];
  });
}

function assinarImagemDaCena(c: CenaTimeline, pastaProjeto: string): string {
  return listarImagensNaTela(c)
    .map((img) => localizarImagemDoProjeto(img, pastaProjeto))
    .filter((real): real is string => Boolean(real))
    .map((real) => statSync(real))
    .map((st) => `${st.size}:${Math.round(st.mtimeMs)}`)
    .join(',');
}

// O filme sai do quadro do vídeo inteiro: o lugar do segmento e as trocas que o tocam mudam a imagem.
function assinarFilme(tl: TimelineProjeto, c: CenaTimeline) {
  if (!tl.filme_antigo) return undefined;
  const fim = c.inicio + c.duracao;
  return {
    forca: tl.filme_antigo,
    inicio: c.inicio,
    total: fim > tl.duracao - QUADROS_DO_FIM ? tl.duracao : undefined,
    trocas: listarQuadrosDeTroca(tl).filter((t) => t - antecedenciaDaMarca(tl.formato.fps) < fim && t + LUZ_DA_TROCA.length > c.inicio),
  };
}

// Só entram no hash da cena que tem selo.
const ARQUIVOS_DO_SELO = ['_base/selo.tsx', '_base/selos_na_tela.tsx'];

export function hashSegmentoCena(
  tl: TimelineProjeto,
  c: CenaTimeline,
  escala: number,
  assinaturaBase: string,
  pastaProjeto: string,
): string {
  const tiraDePapel = tl.legendas && tl.legenda.modo === 'tira_papel';
  const arqCena = path.join(DIR_PERFIS, caminhoRelativoFonteCena(c.tipo));
  const metadados = METADADOS_CENAS[c.tipo];
  const comuns = [...(metadados?.arquivos_comuns ?? []), ...(c.selos ? ARQUIVOS_DO_SELO : [])];
  const dosTempos = arquivosDeTempoDaCena(c.tipo).length ? ARQUIVOS_DOS_TEMPOS.map((a) => path.join(DIR_ENGINE, a)) : [];
  const codigoCena = [arqCena, ...comuns.map((a) => path.join(DIR_PERFIS, a)), ...dosTempos]
    .map((a) => (existsSync(a) ? readFileSync(a, 'utf-8') : c.tipo))
    .join('');

  const indice = tl.cenas.findIndex((x) => x.id === c.id);
  const atraso = lerComeco(tl, indice).atraso;
  const atrasoDaSeguinte = indice + 1 < tl.cenas.length ? lerComeco(tl, indice + 1).atraso : 0;

  // `sons` só muda o áudio: a imagem da cena não é refeita.
  const { sons, ...paramsDaImagem } = c.params;
  const payload = JSON.stringify({
    v: VERSAO_DO_HASH,
    escala,
    formato: tl.formato,
    tema: tl.tema,
    vinheta: tl.vinheta,
    filme: assinarFilme(tl, c),
    legenda: tiraDePapel ? tl.legenda : null,
    falasCena: tiraDePapel ? falasVisiveisNaCena(tl, c) : null,
    // `undefined` some do JSON: o hash das cenas que não usam a fala não muda.
    palavrasDaCena: metadados?.usa_tempo_da_fala ? listarPalavrasDaCena(tl.falas, c) : undefined,
    legendasCena: metadados?.usa_legendas ? tl.legendas : undefined,
    movimentoCena: metadados?.usa_movimento ? resolverMovimentos(tl.cenas.map((x) => x.params))[indice] : undefined,
    // Os primeiros quadros mostram a cena anterior, e a seguinte pode alongar esta.
    anterior: atraso ? [atraso, hashSegmentoCena(tl, tl.cenas[indice - 1], escala, assinaturaBase, pastaProjeto)] : undefined,
    atrasoDaSeguinte: atrasoDaSeguinte || undefined,
    cena: {
      id: c.id,
      primeira: tl.cenas[0]?.id === c.id,
      duracao: c.duracao,
      vez: c.vez,
      tipo: c.tipo,
      transicao: c.transicao,
      params: paramsDaImagem,
      selos: c.selos,
    },
    assinaturaMidia: assinarImagemDaCena(c, pastaProjeto),
  });

  return createHash('sha1')
    .update(payload)
    .update(assinaturaBase)
    .update(codigoCena)
    .digest('hex')
    .slice(0, 10);
}
