// Um quadro parado do Remotion por opção, num navegador só.
import path from 'node:path';
import { DIR_ENGINE } from '../caminhos.ts';
import { renderizarQuadrosParados } from '../render/quadros_parados.ts';
import type { DadosDaThumb } from './tipos.ts';

export type ThumbParaGravar = { dados: DadosDaThumb; saida: string };

export async function renderizarThumbs(thumbs: ThumbParaGravar[], publicDir: string): Promise<void> {
  await renderizarQuadrosParados({
    entrada: path.join(DIR_ENGINE, 'thumbs/entrada_thumbs.tsx'),
    composicao: 'thumb',
    publicDir,
    quadros: thumbs.map(({ dados, saida }) => ({ inputProps: { thumb: dados }, saida })),
  });
}
