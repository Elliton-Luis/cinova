// O desenho é `cenas/quebra.tsx`.
import { txt } from '../../_base/leitura_de_params.ts';
import { lerPoligono } from '../parametros.ts';
import type { Efeito } from './tipos.ts';

export const quebra: Efeito = {
  nome: 'quebra',
  diz: 'A coisa negada racha e cai.',
  frase: 'A ambição não é esse degrau que prometeram.',
  pede: [
    { parametro: 'area', forma: 'area="x,y;x,y;x,y" (3 pontos ou mais, de 0 a 1)', vale: (p) => lerPoligono(txt(p, 'area')).length > 0 },
    { parametro: 'fundo_limpo', forma: 'fundo_limpo="originais/imagens/obra_fundo.jpg" (o fundo sem a figura)' },
  ],
  exemplo: 'efeito=quebra area="0.3,0.2;0.6,0.2;0.6,0.7;0.3,0.7" fundo_limpo="originais/imagens/obra_fundo.jpg"',
  segundos_minimos: 2,
  segundos_ideais: 2,
  som: { nome: 'impacto', volume: 0.45 },
};
