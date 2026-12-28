import { negativar } from './negativo.ts';
import { ALTURA, criarTela, degradar, desenharObra, LARGURA, maiusculas, medir, type Desenho, type Quadro } from './pincel.ts';

const PALAVRA = { largura: 1190, altura: 340, centro: 500 };
const OBRA_ESTREITA = 820;
const FIO = 6;

// Uma obra em pé, esticada até 1280, perderia o assunto: ela fica no meio e some nos lados.
function desenharFundo(quadro: Quadro): void {
  const { pincel, obra, dados: { cores } } = quadro;
  pincel.fillStyle = cores.escuro;
  pincel.fillRect(0, 0, LARGURA, ALTURA);
  const estreita = obra.naturalWidth / obra.naturalHeight < 1.2;
  const largura = estreita ? OBRA_ESTREITA : LARGURA;
  const x = (LARGURA - largura) / 2;
  desenharObra(quadro, { x, largura });
  if (!estreita) return;
  degradar(pincel, cores.escuro, x, x + 200);
  degradar(pincel, cores.escuro, x + largura, x + largura - 200);
}

export const desenharCruza: Desenho = (quadro) => {
  desenharFundo(quadro);
  const { params, fontes, cores } = quadro.dados;
  const texto = maiusculas(params.texto.replaceAll(' / ', ' '));
  const medida = medir(texto, fontes.forte, PALAVRA.largura, PALAVRA.altura);
  const x = (LARGURA - medida.largura) / 2 + medida.recuo;
  const base = PALAVRA.centro + (medida.subida - medida.descida) / 2;
  const letra = criarTela();
  const contorno = criarTela();
  letra.font = contorno.font = medida.fonte;
  letra.fillText(texto, x, base);
  contorno.lineWidth = FIO;
  contorno.strokeText(texto, x, base);
  contorno.fillText(texto, x, base);
  negativar(quadro.pincel, { letra, contorno }, cores.claro, cores.escuro, params.negativo === 'cor');
};
