// T45 comp. 4 e 5: título de 40 e apoio de 60 caracteres cabem, sem sobreposição, nos dois formatos.
import './ambiente_isolado.ts';
import { APOIO, conferirLimites, TITULO } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

conferirLimites(MODELO, 'T45', [
  ['obra_antes', `titulo="${TITULO}" rotulos="Terra;Solo;Rua"`, [TITULO, 'Terra', 'Solo', 'Rua']],
  ['obra_etapa', `numero=2 titulo="${TITULO}" texto="${APOIO}" rotulos="Sapata;Viga;Laje"`, [TITULO, APOIO, 'Sapata', 'Viga', 'Laje']],
  ['obra_comparacao', `titulo="${TITULO}" antes="Antes" depois="Depois"`, [TITULO, 'Antes', 'Depois'], 0.5],
  ['obra_dados', `itens="120 m²|Área construída;3|Quartos;2|Vagas" fonte="${APOIO}"`, ['120 m²', 'Quartos', 'Vagas', APOIO]],
  ['obra_final', `marca="Loja Modelo" chamada="${TITULO}" apoio="${APOIO}" aviso="Exemplo."`, ['Loja Modelo', TITULO, APOIO, 'Exemplo.']],
]);
