// O som de uma live não cabe na memória (3 h são 2 GB): o arquivo bruto é lido em blocos.
import { closeSync, fstatSync, openSync, readSync } from 'node:fs';
import { medirJanelas, AMOSTRAS_POR_JANELA } from './picos_de_volume.ts';
import { AMOSTRAS_POR_QUADRO, type Trecho } from './tipos.ts';

const JANELAS_POR_BLOCO = 100;
const BYTES_POR_AMOSTRA = Float32Array.BYTES_PER_ELEMENT;

function comArquivo<T>(arquivo: string, acao: (descritor: number, amostras: number) => T): T {
  const descritor = openSync(arquivo, 'r');
  try {
    return acao(descritor, Math.floor(fstatSync(descritor).size / BYTES_POR_AMOSTRA));
  } finally {
    closeSync(descritor);
  }
}

// Onde o arquivo acaba antes, o destino fica como estava.
function preencher(descritor: number, destino: Float32Array, primeira_amostra: number): void {
  const bytes = new Uint8Array(destino.buffer, destino.byteOffset, destino.byteLength);
  let lidos = 0;
  while (lidos < bytes.length) {
    const agora = readSync(descritor, bytes, lidos, bytes.length - lidos, primeira_amostra * BYTES_POR_AMOSTRA + lidos);
    if (!agora) return;
    lidos += agora;
  }
}

export function medirVolumesDoArquivo(arquivo: string): number[] {
  return comArquivo(arquivo, (descritor, total) => {
    const bloco = new Float32Array(AMOSTRAS_POR_JANELA * JANELAS_POR_BLOCO);
    const volumes: number[] = [];
    for (let inicio = 0; inicio < total; inicio += bloco.length) {
      const parte = bloco.subarray(0, Math.min(bloco.length, total - inicio));
      preencher(descritor, parte, inicio);
      volumes.push(...medirJanelas(parte, 1));
    }
    return volumes;
  });
}

// Só o que fica vai para a memória. Devolve o som junto e o lugar de cada trecho dentro dele.
export function lerTrechosDoArquivo(
  arquivo: string,
  trechos: Trecho[],
  primeiro_quadro: number,
): { amostras: Float32Array; lugares: Trecho[] } {
  let quadros = 0;
  const lugares = trechos.map(({ de, ate }) => ({ de: quadros, ate: (quadros += ate - de) }));
  const amostras = new Float32Array(quadros * AMOSTRAS_POR_QUADRO);
  comArquivo(arquivo, (descritor) => {
    lugares.forEach((lugar, i) => {
      const destino = amostras.subarray(lugar.de * AMOSTRAS_POR_QUADRO, lugar.ate * AMOSTRAS_POR_QUADRO);
      preencher(descritor, destino, (trechos[i]!.de - primeiro_quadro) * AMOSTRAS_POR_QUADRO);
    });
  });
  return { amostras, lugares };
}
