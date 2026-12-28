// Tema claro: o objeto pousa no papel. Tema escuro: o objeto sai da sombra.
import { ESCURECER_O_VERMELHO, TINTA } from './papel.ts';
import { estenderPapel } from './pergaminho.ts';
import { recortarFundoClaro } from './recorte.ts';
import { alterarPixels, ALTURA, comSombra, criarTela, degradar, desenharObra, escrever, escurecer, espelhar, LARGURA, maiusculas, medir, type Desenho, type Quadro } from './pincel.ts';

const NO_PAPEL = { x: 40, largura: 560, esfumar: 100 };
const NO_ESCURO = { largura: 700, fim: 420, borda: 70 };
const TEXTO = { x: 640, largura: 560, base: 410 };
const FAMILIA = 'ArchivoDoc';

// Multiplica o objeto no papel: o fundo claro da foto dele some.
function pousar(quadro: Quadro): void {
  const inicio = espelhar(quadro, NO_PAPEL.x, NO_PAPEL.largura);
  const obra = criarTela();
  desenharObra({ ...quadro, pincel: obra }, { x: inicio, largura: NO_PAPEL.largura });
  const o = obra.getImageData(inicio, 0, NO_PAPEL.largura, ALTURA).data;
  const branco = [0, 1, 2].map((k) => {
    const tons = new Uint8Array(o.length / 4).map((_, i) => o[i * 4 + k]).sort();
    return Math.max(1, tons[Math.floor(tons.length * 0.88)]);
  });
  alterarPixels(quadro.pincel, (p) => {
    for (let j = 0; j < o.length / 4; j++) {
      const [dx, y] = [j % NO_PAPEL.largura, Math.floor(j / NO_PAPEL.largura)];
      const forca = Math.min(1, dx / NO_PAPEL.esfumar, (NO_PAPEL.largura - dx) / NO_PAPEL.esfumar);
      const i = (y * LARGURA + inicio + dx) * 4;
      for (let k = 0; k < 3; k++) p[i + k] *= 1 - (1 - Math.min(1, o[j * 4 + k] / branco[k]) ** 1.25) * forca;
    }
  });
}

function escurecerFundo(quadro: Quadro): void {
  const { pincel, dados: { cores } } = quadro;
  pincel.fillStyle = cores.escuro;
  pincel.fillRect(0, 0, LARGURA, ALTURA);
  const inicio = espelhar(quadro, 0, NO_ESCURO.largura);
  const obra = criarTela();
  desenharObra({ ...quadro, pincel: obra }, { x: inicio, largura: NO_ESCURO.largura });
  if (quadro.dados.params.recorte !== 'nao') recortarFundoClaro(obra, inicio, NO_ESCURO.largura);
  pincel.drawImage(obra.canvas, 0, 0);
  degradar(pincel, cores.escuro, espelhar(quadro, NO_ESCURO.largura, 0), espelhar(quadro, NO_ESCURO.fim, 0));
  // A beirada da foto digitalizada também some.
  degradar(pincel, cores.escuro, espelhar(quadro, 0, 0), espelhar(quadro, NO_ESCURO.borda, 0));
}

export const desenharObjeto: Desenho = (quadro) => {
  const { pincel, dados: { params, cores, tema_claro } } = quadro;
  if (tema_claro) {
    estenderPapel(quadro);
    pousar(quadro);
  } else escurecerFundo(quadro);
  const grande = maiusculas(params.texto.replaceAll(' / ', ' '));
  const palavra = medir(grande, FAMILIA, TEXTO.largura, 250, 600, '900');
  const frase = medir(params.frase, FAMILIA, TEXTO.largura, 64, 600, '900');
  const baseDaFrase = TEXTO.base + palavra.descida + 34 + frase.subida;
  const [corDaPalavra, corDaFrase] = tema_claro
    ? [TINTA, escurecer(cores.carimbo, ESCURECER_O_VERMELHO)]
    : [cores.claro, cores.forte];
  comSombra(pincel, () => {
    escrever(pincel, grande, palavra, espelhar(quadro, TEXTO.x, palavra.largura), TEXTO.base, corDaPalavra);
    escrever(pincel, params.frase, frase, espelhar(quadro, TEXTO.x, frase.largura), baseDaFrase, corDaFrase);
  }, tema_claro ? 0 : 22, tema_claro ? 0 : 4);
};
