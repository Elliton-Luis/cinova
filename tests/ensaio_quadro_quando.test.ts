// T10 comp. 3c: cada cena usa o quando_ de cada elemento, medido no quadro.
import { prepararQuadros } from './quadro_de_teste.ts';
import { testarQuando } from './quando_de_teste.ts';

prepararQuadros();

testarQuando([
  ['ensaio_frase', 'texto="Muro" chapeu="Memória"', ['chapeu'], []],
  [
    'ensaio_comparacao',
    'esq_titulo="Muro" esq_texto="Separa tudo" dir_titulo="Ponte" dir_texto="Une tudo" carimbo="TESE"',
    ['esq_titulo', 'esq_texto', 'dir_titulo', 'dir_texto', 'carimbo'], [],
  ],
  [
    'ensaio_imagem_texto', 'imagem="alta.png" chapeu="Roma" titulo="O fim" texto="Nada dura" carimbo="FATO"',
    ['imagem', 'chapeu', 'titulo', 'texto', 'carimbo'], [],
  ],
]);
