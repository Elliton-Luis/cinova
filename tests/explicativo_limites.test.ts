// T43 comp. 4 e 5: título de 40 e apoio de 60 caracteres cabem, sem sobreposição, nos dois formatos.
import './ambiente_isolado.ts';
import { MODELO } from './explicativo_de_teste.ts';
import { APOIO, conferirLimites, TITULO } from './modelo_tela_de_teste.ts';

const CINCO = 'pessoa;celular;documento;loja;predio';

conferirLimites(MODELO, 'T43', [
  ['explica_pergunta', `texto="${TITULO}"`, [TITULO]],
  ['explica_mapa', `desenhos="${CINCO}" titulo="${TITULO}"`, [TITULO], 0.5],
  ['explica_etapa', `desenhos="${CINCO}" numero=3 titulo="${TITULO}" texto="${APOIO}"`, [TITULO, APOIO]],
  ['explica_dado', `valor="48 h" rotulo="${TITULO}" fonte="${APOIO}"`, ['48 h', TITULO, APOIO]],
  ['explica_acao', `marca="Loja Modelo" acao="${TITULO}" contato="${APOIO}" aviso="Exemplo."`, ['Loja Modelo', TITULO, APOIO, 'Exemplo.']],
]);
