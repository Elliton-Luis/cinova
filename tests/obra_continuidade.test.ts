// T45: cada etapa da obra começa no quadro em que a anterior terminou, a menos do texto.
import './ambiente_isolado.ts';
import { conferirContinuidade } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

// Cenas da demonstração: 0 é o terreno, 1 a 4 são as etapas.
conferirContinuidade(MODELO, 'T45', [[1, 'terreno e etapa 1'], [2, 'etapas 1 e 2'], [3, 'etapas 2 e 3'], [4, 'etapas 3 e 4']]);
