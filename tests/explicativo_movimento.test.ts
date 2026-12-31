// T43 comp. 6: nada fica parado por mais de 2 s; a cena final fica parada por 3 s ou mais.
import './ambiente_isolado.ts';
import { MODELO } from './explicativo_de_teste.ts';
import { conferirMovimento } from './modelo_tela_de_teste.ts';

conferirMovimento(MODELO, 'T43', 'explica_acao');
