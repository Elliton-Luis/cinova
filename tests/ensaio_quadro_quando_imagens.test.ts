// T10 comp. 3c: cada cena usa o quando_ de cada elemento, medido no quadro.
import { prepararQuadros } from './quadro_de_teste.ts';
import { testarQuando } from './quando_de_teste.ts';

prepararQuadros();

testarQuando([
  ['ensaio_imagem', 'imagem="alta.png" faixa="Um mapa antigo" carimbo="VEJA"', ['imagem', 'faixa', 'carimbo'], []],
  ['ensaio_mapa', 'centro="Poder" ramos="Igreja: dogma; Armas: lanças"', ['centro'], [['ramos', 2]]],
  [
    'ensaio_linha_tempo', 'titulo="Disputa" subtitulo="Dois marcos" eventos="1277|Censura;1323|Resposta"',
    ['titulo', 'subtitulo'], [['eventos', 2]],
  ],
]);
