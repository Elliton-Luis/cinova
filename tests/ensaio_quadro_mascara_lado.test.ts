// T11 comp. 4: a linha mascarada ao lado da imagem e no encerramento.
import { testarMascara } from './mascara_de_teste.ts';
import { prepararQuadros } from './quadro_de_teste.ts';

prepararQuadros();

// Com quando_, a linha entra com "porta" no quadro 40. O nome do canal entra no começo da cena, até o quadro 7.
testarMascara([
  [
    'texto ao lado da imagem', 'ensaio_imagem_texto | 6s | titulo="O fim"',
    'texto="porta aberta" quando_texto="porta"', ['porta', 40], [42, 55],
  ],
  ['nome do canal no encerramento', 'ensaio_encerramento | 6s |', 'titulo="porta aberta"', null, [2, 22]],
]);
