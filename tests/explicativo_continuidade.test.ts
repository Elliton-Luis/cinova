// T43: o corte entre mapa e etapas parece uma câmera contínua: os dois quadros são iguais sem o texto.
import './ambiente_isolado.ts';
import { MODELO } from './explicativo_de_teste.ts';
import { conferirContinuidade } from './modelo_tela_de_teste.ts';

// Cenas da demonstração: 1 é o mapa apagado, 2 a 5 são as etapas, 6 é o mapa aceso.
conferirContinuidade(MODELO, 'T43', [
  [2, 'mapa apagado e etapa 1'], [3, 'etapas 1 e 2'], [4, 'etapas 2 e 3'], [5, 'etapas 3 e 4'], [6, 'etapa 4 e mapa aceso'],
]);
