// T10 comp. 3c nas cenas e nos parâmetros da T11: quando_ muda quando o elemento entra.
import { prepararQuadros } from './quadro_de_teste.ts';
import { testarQuando } from './quando_de_teste.ts';

prepararQuadros();

testarQuando([
  ['ensaio_frase', 'texto="Muro" resposta="Não."', ['resposta'], []],
  [
    'ensaio_dueto', 'esq_imagem="vermelho.png" dir_imagem="azul.png" esq_texto="Prece" dir_texto="Bomba"',
    ['esq_texto', 'dir_texto'], [],
  ],
  // T31 comp. 10c: sem obra o título não espera a fala; com a marca, o quando_ continua a mandar.
  ['ensaio_encerramento', 'titulo="Canal de Teste" imagem="marca.png"', ['titulo'], []],
]);
