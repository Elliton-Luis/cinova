import type { EstiloDoCorte } from '../../engine/corte/tipos.ts';

const AMARELO = '#FFD724';
const BRANCO = '#FFFFFF';

export const ESTILO_DO_CORTE: EstiloDoCorte = {
  fonte: 'Barlow Condensed ExtraBold',
  arquivo_da_fonte: 'BarlowCondensed-ExtraBold.ttf',
  cor_do_contorno: '#101010',
  cores_das_pessoas: [AMARELO, '#4AD8FF', '#7CF25B', '#FF7AC6'],
  titulo: { y: 400, tamanho: 112, cores: [BRANCO, AMARELO], contorno: 8, sombra: 4 },
  legenda: { y: 1410, tamanho: 128, cor: BRANCO, destaque: AMARELO, escala_do_destaque: 116, contorno: 9, sombra: 5 },
};
