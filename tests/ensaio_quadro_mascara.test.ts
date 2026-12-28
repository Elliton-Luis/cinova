// T11 comp. 4: a linha mascarada no texto sobre a imagem cheia.
import { testarMascara } from './mascara_de_teste.ts';
import { prepararQuadros } from './quadro_de_teste.ts';

prepararQuadros();

// Com quando_, a linha entra com "porta" no quadro 40. O nome do canal entra no começo da cena, até o quadro 7.
testarMascara([
  [
    'texto da imagem cheia', 'ensaio_imagem | 6s | imagem="claro.png" modo="cheia" titulo="O fim"',
    'texto="porta aberta" quando_texto="porta"', ['porta', 40], [42, 55],
  ],
]);
