// T44 comp. 8: trocar as 2 cores do tema muda a interface e os textos, sem sobrar a cor antiga.
import './ambiente_isolado.ts';
import { MODELO } from './lancamento_de_teste.ts';
import { conferirTrocaDeCores } from './modelo_tela_de_teste.ts';

conferirTrocaDeCores(MODELO, 'T44', [[200, 240, 75], [255, 107, 74]], [
  'lanca_gancho | 4s | texto="Agenda cheia." destaque="cheia."',
  'lanca_tela | 4s | produto="Loja" titulo="Tudo aqui." itens="Ana|Corte;Bruno|Barba"',
  'lanca_acao | 4s | titulo="Marque." campo="Nome" digitado="Diego" botao="Enviar"',
  'lanca_resultado | 4s | titulo="Pronto." itens="Ana|Corte;Bruno|Barba" novo="Caio|Corte" aviso_na_tela="Confirmado"',
  'lanca_final | 4s | marca="Loja" chamada="Venha"',
]);
