// T44 comp. 4 e 5: título de 40 e apoio de 60 caracteres cabem, sem sobreposição, nos dois formatos.
import './ambiente_isolado.ts';
import { MODELO } from './lancamento_de_teste.ts';
import { APOIO, conferirLimites, TITULO } from './modelo_tela_de_teste.ts';

// O gancho tem de 2 a 5 palavras.
const GANCHO = 'Agendamento confirmado, atendimento bom.';

conferirLimites(MODELO, 'T44', [
  ['lanca_gancho', `texto="${GANCHO}"`, [GANCHO]],
  ['lanca_tela', `produto="Loja Modelo" titulo="${TITULO}" itens="Ana|Corte;Bruno|Barba"`, ['Loja Modelo', TITULO, 'Ana', 'Barba']],
  ['lanca_acao', `titulo="${TITULO}" campo="Nome" digitado="Diego" botao="Enviar"`, [TITULO, 'Diego']],
  ['lanca_resultado', `titulo="${TITULO}" itens="Ana|Corte;Bruno|Barba" novo="Caio|Corte" aviso_na_tela="Confirmado"`, [TITULO, 'Caio']],
  ['lanca_final', `marca="Loja Modelo" chamada="${TITULO}" apoio="${APOIO}" aviso="Exemplo."`, ['Loja Modelo', TITULO, APOIO, 'Exemplo.']],
]);
