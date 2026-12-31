// Fichas das cenas da obra em etapas. Entram no catálogo geral em `perfis/catalogo_cenas.ts`.
import type { EspecificacaoCatalogoCena } from '../catalogo_cenas.ts';
import { sonsDaComparacao, sonsDaEtapa, sonsDaFinal, sonsDoAntes, sonsDosDados } from './cenas/comum/tempos.ts';

const comum = [
  'ancoras.ts', 'cores.ts', 'mundo.ts', 'mundo_visto.tsx', 'palco.tsx', 'parametros.ts', 'ritmo.ts', 'rotulos.tsx', 'tempos.ts', 'textos.tsx',
].map((a) => `comum/${a}`);
const desenhos = [
  'andaime.tsx', 'caminhao.tsx', 'casario.tsx', 'gente.tsx', 'rua_velha.tsx', 'canteiro.tsx', 'canteiro_maquinas.tsx', 'casa.tsx', 'casa_acabamento.tsx', 'escavacao.tsx',
  'escavadeira.tsx', 'fundacao.tsx', 'grua.tsx', 'obra.tsx', 'obra_casa.tsx', 'obra_predio.tsx', 'obra_rua.tsx', 'paisagem.tsx', 'predio.tsx',
  'predio_acabamento.tsx', 'rolo.tsx', 'rua.tsx', 'rua_acabamento.tsx', 'solo.tsx', 'traco.ts',
].map((a) => `desenhos/${a}`);

const EM_COMUM = [
  '_base/fontes.ts',
  '_base/tela.ts',
  '_base/cor.ts',
  '_base/quebra.ts',
  '_base/fonte_pronta.ts',
  '_base/frase.tsx',
  'obra_em_etapas/perfil.json', // as cores de fábrica
  ...[...comum, ...desenhos].map((a) => `obra_em_etapas/cenas/${a}`),
];

// Os rótulos saem antes do corte: a folha rápida olha um instante antes.
const comRotulos = (_params: unknown, _palavras: unknown, { duracao, fps }: { duracao: number; fps: number }) => Math.max(0, duracao - Math.round(0.45 * fps));

const OBRA = 'obra=: casa (padrão), predio ou rua; repita em todas as cenas';
const ROTULOS = 'rotulos="a;b;c": até 3 etiquetas com seta';
// `obra` vale para o vídeo todo: a cena que a omite mostra a casa, e o `validar` avisa.
const ficha = (tipo: string) => ({
  tipo,
  arquivo_fonte: `obra_em_etapas/cenas/${tipo}.tsx`,
  arquivos_comuns: EM_COMUM,
  parametros_do_video: ['obra'],
  padroes_do_video: { obra: 'casa' },
});

export const CENAS_DA_OBRA: Record<string, EspecificacaoCatalogoCena> = {
  obra_antes: {
    ...ficha('obra_antes'),
    parametros_obrigatorios: ['titulo'],
    limites_de_caracteres: { titulo: 40 },
    quadro_completo: comRotulos,
    instantes_das_acoes: sonsDoAntes,
    exemplo: { descricao: 'O terreno como está hoje, visto em corte.', segundos: 4, params: { titulo: 'Hoje, só o terreno.', obra: 'casa', rotulos: 'Terra solta;Solo firme' } },
    parametros: ['titulo="Título": obrigatório', OBRA, ROTULOS],
  },
  obra_etapa: {
    ...ficha('obra_etapa'),
    parametros_obrigatorios: ['numero', 'titulo'],
    limites_de_caracteres: { titulo: 40, texto: 60 },
    quadro_completo: comRotulos,
    instantes_das_acoes: sonsDaEtapa,
    exemplo: {
      descricao: 'Uma etapa é construída sobre a anterior, com as máquinas trabalhando.',
      segundos: 6,
      params: { numero: 2, obra: 'casa', titulo: 'Fazer a fundação', texto: 'O que ninguém vê segura tudo.', rotulos: 'Sapata;Viga baldrame' },
    },
    parametros: ['numero=1: obrigatório, de 1 a 4', 'titulo="Título": obrigatório', 'texto="Apoio"', ROTULOS, OBRA],
  },
  obra_comparacao: {
    ...ficha('obra_comparacao'),
    parametros_obrigatorios: ['titulo'],
    limites_de_caracteres: { titulo: 40 },
    instantes_das_acoes: sonsDaComparacao,
    quadro_completo: (_params, _palavras, { duracao }) => Math.round(duracao * 0.66),
    exemplo: { descricao: 'Uma linha corre pela tela e revela o antes e o depois.', segundos: 5, params: { titulo: 'Do chão à chave.', antes: 'Antes', depois: 'Depois', obra: 'casa' } },
    parametros: ['titulo="Título": obrigatório', 'antes="Antes"', 'depois="Depois"', OBRA],
  },
  obra_dados: {
    ...ficha('obra_dados'),
    parametros_obrigatorios: ['itens'],
    instantes_das_acoes: sonsDosDados,
    exemplo: { descricao: 'De 1 a 3 números da obra, com a origem.', segundos: 4.5, params: { itens: '4|etapas da obra;1|equipe responsável', fonte: 'Fonte: plano da obra', obra: 'casa' } },
    parametros: ['itens="valor|rótulo;valor|rótulo": obrigatório, de 1 a 3', 'fonte="Origem"', OBRA],
  },
  obra_final: {
    ...ficha('obra_final'),
    parametros_obrigatorios: ['marca', 'chamada'],
    instantes_das_acoes: sonsDaFinal,
    exemplo: {
      descricao: 'A obra pronta, com a luz acesa, a marca e o convite.',
      segundos: 5,
      params: { marca: 'Construtora Exemplo', chamada: 'Veja a sua obra antes de começar', aviso: 'Empresa fictícia. Desenho ilustrativo, sem valor técnico.', obra: 'casa' },
    },
    parametros: ['marca="Nome": obrigatório', 'chamada="Convite": obrigatório', 'apoio="Texto"', 'aviso="Texto pequeno"', OBRA],
  },
};
