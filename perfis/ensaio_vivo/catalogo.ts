// Ficha das 3 cenas vivas. Os componentes entram por `registro_cenas.ts`.
import type { PalavraDaCena, TempoDaCena } from '../../engine/roteiro/tempo_dos_elementos.ts';
import { txt } from '../_base/leitura_de_params.ts';
import type { EspecificacaoCatalogoCena } from '../catalogo_cenas.ts';
import { efeitosAoAlcance, EFEITOS_DO_QUADRO, lerEfeito, listarFaltasDoEfeito, NOMES_DE_EFEITO } from './efeitos/registro.ts';
import { segundosAposAPalavra } from './tempos.ts';
import { lerCamera } from './parametros.ts';
import { lerAureola } from './parametros.ts';
import { temposDaDefinicaoViva, temposDaTroca, temposDoQuadro } from './tempos.ts';

type Params = Record<string, unknown>;

const ASSENTAMENTO_S = 1.1;
const RISER_ANTES_DO_EFEITO_S = 1.5;
const LIVRO_DEPOIS_DA_QUEBRA_S = 0.2;

const PASTA = 'ensaio_vivo';
const COMUNS = [
  '../engine/roteiro/tempo_dos_elementos.ts', '_base/tela.ts', '_base/midia.ts', `${PASTA}/parametros.ts`, `${PASTA}/tempos.ts`,
  ...['camera.ts', 'palco.tsx', 'textos.tsx'].map((a) => `${PASTA}/cenas/${a}`),
  ...['texto.tsx', 'comum.tsx', 'mascara.tsx', 'destaque.ts', 'imagem.ts'].map((a) => `ensaio_escuro/cenas/${a}`),
];
const COMUNS_DOS_EFEITOS = [
  ...['quebra.tsx', 'chao_cai.tsx', 'cacos.tsx', 'fragmentos.ts', 'particulas.tsx', 'brilho.tsx', 'efeito.tsx'].map((a) => `${PASTA}/cenas/${a}`),
  ...['registro', ...EFEITOS_DO_QUADRO.map((e) => e.nome), 'base/gl', 'base/passada', 'base/ruido', 'base/tela2d'].map((a) => `${PASTA}/efeitos/${a}.ts`),
];

const DA_FALA = { usa_tempo_da_fala: true, usa_legendas: true, texto_grande_dispensa_legenda: true } as const;

const depois = (quadros: number[], { fps }: TempoDaCena) => Math.max(...quadros) + Math.round(ASSENTAMENTO_S * fps);

function instantesDoQuadro(p: Params, palavras: PalavraDaCena[], tempo: TempoDaCena): Record<string, number> {
  const { titulo, efeito } = temposDoQuadro(p, palavras, tempo);
  if (efeito === null) return { titulo };
  // O `area` e o `fundo_limpo` só têm som no golpe: o desenho tem o seu, no começo dele.
  if (lerEfeito(p)?.montar) return { titulo, efeito };
  const quebra = txt(p, 'efeito') === 'quebra';
  return {
    titulo,
    efeito,
    area: Math.max(0, efeito - Math.round(RISER_ANTES_DO_EFEITO_S * tempo.fps)),
    ...(quebra ? { fundo_limpo: efeito + Math.round(LIVRO_DEPOIS_DA_QUEBRA_S * tempo.fps) } : {}),
  };
}

function sonsDoEfeito(p: Params) {
  const efeito = lerEfeito(p);
  const som = efeito?.montar ? efeito.som : null;
  return som ? [{ som: som.nome, com: 'efeito', volume: som.volume, duracao_s: som.duracao_s, prioridade: 5 }] : [];
}

const lerZooms = (params: Record<string, unknown>): number[] => lerCamera(params).map((p) => p.zoom);
const CAMERA = 'camera="x,y,zoom;x,y,zoom": 2 pontos, do todo ao detalhe que a fala cita; frações da imagem';
const CREDITO = 'credito="Autor, obra"';

export const CENAS_DO_ENSAIO_VIVO: Record<string, EspecificacaoCatalogoCena> = {
  vivo_quadro: {
    ...DA_FALA,
    tipo: 'vivo_quadro',
    arquivo_fonte: `${PASTA}/cenas/vivo_quadro.tsx`,
    arquivos_comuns: [...COMUNS, ...COMUNS_DOS_EFEITOS],
    campos_de_imagem: ['imagem', 'recorte', 'fundo_limpo'],
    parametros_obrigatorios: ['imagem'],
    exigencias: listarFaltasDoEfeito,
    gesto_forte: (p) => lerEfeito(p) !== null,
    efeito_usado: (p) => lerEfeito(p)?.nome ?? null,
    efeitos_ao_alcance: efeitosAoAlcance,
    segundos_minimos: (p) => lerEfeito(p)?.segundos_minimos ?? 0,
    segundos_apos_a_palavra: segundosAposAPalavra,
    zooms_da_camera: lerZooms,
    efeitos: EFEITOS_DO_QUADRO,
    sons_da_cena: sonsDoEfeito,
    valores_com_padrao: { lado: { aceitos: ['esquerda', 'baixo'], padrao: 'baixo' }, efeito: { aceitos: NOMES_DE_EFEITO, padrao: 'nenhum' } },
    limites_de_caracteres: { titulo: 40 },
    parametros_do_texto_grande: ['titulo'],
    quandos_lidos: () => ['efeito', 'titulo', 'risco'],
    instantes_dos_elementos: instantesDoQuadro,
    quadro_completo: (p, palavras, tempo) => {
      const t = temposDoQuadro(p, palavras, tempo);
      return depois([t.titulo, t.risco, t.fimDoEfeito ?? 0], tempo);
    },
    exemplo: {
      descricao: 'A pintura faz o que a fala diz: a câmera anda, a figura quebra ou o chão cai.',
      segundos: 6,
      params: { imagem: 'originais/imagens/obra.jpg', chapeu: 'ANTES DE COMEÇAR', titulo: 'Há tempo para tudo?', risco: 'para tudo', lado: 'esquerda' },
    },
    parametros: [
      'imagem="originais/imagens/obra.jpg" (obrigatória)', CAMERA, CREDITO,
      'chapeu="ANTES DE COMEÇAR"', 'titulo="Até 40 caracteres"', 'destaque="palavras em dourado"', 'risco="palavras riscadas em vermelho"',
      'lado=baixo: esquerda ou baixo', `efeito=nenhum: ${NOMES_DE_EFEITO.slice(1).join(', ')} (veja referencia efeitos)`,
      'area="x,y;x,y;x,y" na quebra, area="0.34" no chão que cai ou area="x,y,raio" na engrenagem',
      'fundo_limpo="..._fundo.jpg" (obrigatório na quebra)', 'recorte="..._recorte.png" (obrigatório no chão que cai)', 'brilho=true: acende os traços claros da área',
      'quando_efeito, quando_titulo, quando_risco="palavra" ou "palavra#2"',
    ],
  },
  vivo_definicao: {
    zooms_da_camera: lerZooms,
    ...DA_FALA,
    tipo: 'vivo_definicao',
    arquivo_fonte: `${PASTA}/cenas/vivo_definicao.tsx`,
    arquivos_comuns: COMUNS,
    parametros_obrigatorios: ['imagem', 'termo', 'significado'],
    limites_de_caracteres: { termo: 24, significado: 90 },
    quandos_lidos: () => ['termo'],
    instantes_dos_elementos: (p, palavras, tempo) => ({ termo: temposDaDefinicaoViva(p, palavras, tempo).termo }),
    quadro_completo: (p, palavras, tempo) => depois([temposDaDefinicaoViva(p, palavras, tempo).termo + 14], tempo),
    exemplo: {
      descricao: 'Definição à esquerda, com a obra viva à direita.',
      segundos: 7,
      params: { imagem: 'originais/imagens/obra.jpg', termo: 'Ambição', origem: 'do latim: andar em volta', significado: 'Desejo forte de subir, de ter mais poder ou mais fama.' },
    },
    parametros: [
      'imagem="originais/imagens/obra.jpg" (obrigatória)', 'termo="Palavra" (obrigatório, até 24)', 'significado="O que quer dizer" (obrigatório, até 90)',
      'origem="do grego"', 'chapeu="Definição"', CAMERA, CREDITO, 'quando_termo="palavra" ou "palavra#2"',
    ],
  },
  vivo_troca: {
    zooms_da_camera: lerZooms,
    ...DA_FALA,
    tipo: 'vivo_troca',
    arquivo_fonte: `${PASTA}/cenas/vivo_troca.tsx`,
    arquivos_comuns: [...COMUNS, `${PASTA}/cenas/aureola.tsx`, `${PASTA}/cenas/particulas.tsx`],
    campos_de_imagem: ['imagem', 'recorte'],
    parametros_obrigatorios: ['imagem', 'recorte'],
    // O recorte fica no lugar: a transição o faria piscar.
    transicao_padrao: 'corte',
    gesto_forte: () => true,
    // O chão cai e o mundo troca atrás da mesma figura: é um momento só.
    continua_o_momento: (anterior, p) => lerEfeito(anterior.params)?.nome === 'chao_cai' && txt(anterior.params, 'recorte') === txt(p, 'recorte'),
    limites_de_caracteres: { titulo: 40, titulo_final: 40 },
    parametros_do_texto_grande: ['titulo', 'titulo_final'],
    quandos_lidos: () => ['titulo', 'aureola', 'titulo_final'],
    instantes_dos_elementos: (p, palavras, tempo) => ({
      recorte: 0,
      ...(lerAureola(p) ? { aureola: temposDaTroca(p, palavras, tempo).aureola } : {}),
    }),
    quadro_completo: (p, palavras, tempo) => {
      const t = temposDaTroca(p, palavras, tempo);
      return depois([t.titulo, t.aureola, t.tituloFinal], tempo);
    },
    exemplo: {
      descricao: 'O mesmo recorte fica no lugar, e outro mundo acende atrás dele.',
      segundos: 7,
      params: { imagem: 'originais/imagens/outra.jpg', recorte: 'originais/imagens/obra_recorte.png', titulo_final: 'Quem sobe quer um trono.' },
    },
    parametros: [
      'imagem="originais/imagens/outra.jpg" (obrigatória)', 'recorte="..._recorte.png" (obrigatório: o da cena anterior)',
      'aureola="x,y,raio": frações da imagem nova', 'titulo="..."', 'destaque="palavras em dourado"', 'titulo_final="..."',
      `${CAMERA} do recorte; o primeiro ponto é o último da cena anterior`, CREDITO,
      'quando_titulo, quando_aureola, quando_titulo_final="palavra" ou "palavra#2"',
    ],
  },
};
