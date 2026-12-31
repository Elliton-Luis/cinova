import { createHash } from 'node:crypto';
import { createReadStream } from 'node:fs';
import { pipeline } from 'node:stream/promises';

const TAMANHO_DO_ID = 12;

// Lê em fluxo: uma gravação pode ser maior que a memória.
export async function identificarArquivo(caminho: string): Promise<string> {
  const resumo = createHash('sha1');
  await pipeline(createReadStream(caminho), resumo);
  return resumo.digest('hex').slice(0, TAMANHO_DO_ID);
}
