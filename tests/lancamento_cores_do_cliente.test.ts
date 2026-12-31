// T44 e T46: letra legível sobre o botão e as faixas com a cor do cliente.
import './ambiente_isolado.ts';
import { MODELO } from './lancamento_de_teste.ts';
import { conferirLetraSobreCorDoCliente } from './modelo_tela_de_teste.ts';

const ITENS = 'itens="09:00 Ana|Corte;10:30 Bruno|Barba"';

conferirLetraSobreCorDoCliente(MODELO, 'T44', [
  'lanca_gancho | 5s | texto="Agenda cheia." destaque="cheia."',
  `lanca_tela | 5s | produto="Loja" titulo="Tudo aqui." ${ITENS}`,
  `lanca_tela | 5s | produto="Loja" titulo="Por etapa." ${ITENS} topo="Abertos;Prontos"`,
  'lanca_acao | 5s | titulo="Marque." campo="Nome" digitado="Diego" botao="Confirmar"',
  `lanca_resultado | 5s | titulo="Pronto." ${ITENS} novo="16:00 Diego|Corte" aviso_na_tela="Horário confirmado"`,
  'lanca_final | 5s | marca="Loja Modelo" chamada="Comece hoje" apoio="O dia em ordem." aviso="Exemplo."',
]);
