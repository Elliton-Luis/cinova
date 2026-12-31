// O desenho é `cenas/chao_cai.tsx`.
import { lerAlturaDoChao } from '../parametros.ts';
import type { Efeito } from './tipos.ts';

export const chao_cai: Efeito = {
  nome: 'chao_cai',
  diz: 'A base some, e a figura fica no escuro.',
  frase: 'Quem chega ao alto descobre que não há nada embaixo.',
  pede: [
    { parametro: 'area', forma: 'area="y" (a altura do chão, de 0 a 1)', vale: (p) => lerAlturaDoChao(p) !== null },
    { parametro: 'recorte', forma: 'recorte="originais/imagens/obra_recorte.png" (a figura que fica)' },
  ],
  exemplo: 'efeito=chao_cai area="0.55" recorte="originais/imagens/obra_recorte.png" fundo_limpo="originais/imagens/obra_fundo.jpg"',
  segundos_minimos: 2,
  segundos_ideais: 2,
  som: { nome: 'impacto', volume: 0.45 },
};
