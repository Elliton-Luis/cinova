// A folha mostra cada thumb em tamanho normal e no tamanho em que o YouTube a lista.
import { executarProcesso } from '../ambiente/processos.ts';

const NORMAL = { largura: 1280, altura: 720 };
const PEQUENA = { largura: 168, altura: 94 };
const MARGEM = 8;

export async function montarFolha(thumbs: string[], saida: string): Promise<void> {
  const linhas = thumbs.map(
    (_, i) =>
      `[${i}:v]split[g${i}][p${i}];[p${i}]scale=${PEQUENA.largura}:${PEQUENA.altura}:flags=lanczos[m${i}];` +
      `[g${i}]pad=${NORMAL.largura + PEQUENA.largura + 3 * MARGEM}:${NORMAL.altura + 2 * MARGEM}:${MARGEM}:${MARGEM}:black[f${i}];` +
      `[f${i}][m${i}]overlay=${NORMAL.largura + 2 * MARGEM}:${MARGEM}[l${i}]`,
  );
  const juntar =
    thumbs.length > 1 ? `${thumbs.map((_, i) => `[l${i}]`).join('')}vstack=inputs=${thumbs.length}[s]` : '[l0]null[s]';
  const r = await executarProcesso('ffmpeg', [
    '-v', 'error', '-y', ...thumbs.flatMap((t) => ['-i', t]),
    '-filter_complex', `${linhas.join(';')};${juntar}`,
    '-map', '[s]', '-frames:v', '1', '-q:v', '3', saida,
  ]);
  if (r.codigo !== 0) throw new Error(`Falha ao montar a folha das thumbs: ${r.erro.trim()}`);
}
