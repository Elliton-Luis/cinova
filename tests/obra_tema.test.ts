// T45 comp. 8: trocar as 2 cores do tema muda os desenhos e os textos, sem sobrar a cor antiga.
import './ambiente_isolado.ts';
import { conferirTrocaDeCores } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

const POR_OBRA = ['casa', 'predio', 'rua'].map((obra) => `obra_etapa | 4s | numero=3 titulo="Passo" obra=${obra}`);

conferirTrocaDeCores(MODELO, 'T45', [[255, 194, 60], [228, 87, 46]], [
  'obra_antes | 4s | titulo="Terreno" rotulos="Solo"',
  ...POR_OBRA,
  'obra_comparacao | 4s | titulo="Pronto" antes="Antes" depois="Depois"',
  'obra_dados | 4s | itens="3|Quartos"',
]);

// Item 10 da T45: a janela acesa fica amarela com qualquer marca. A cena final confere só a cor de apoio.
conferirTrocaDeCores(MODELO, 'T45 luz quente', [[228, 87, 46]], [
  'obra_final | 4s | marca="Loja" chamada="Venha"',
]);
