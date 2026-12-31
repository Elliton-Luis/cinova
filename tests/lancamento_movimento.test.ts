// T44 comp. 6: nada fica parado por mais de 2 s; a cena final fica parada por 3 s ou mais.
import './ambiente_isolado.ts';
import { MODELO } from './lancamento_de_teste.ts';
import { conferirMovimento } from './modelo_tela_de_teste.ts';

conferirMovimento(MODELO, 'T44', 'lanca_final');
