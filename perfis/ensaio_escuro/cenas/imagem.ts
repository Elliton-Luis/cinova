import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { abrirImagem, resolverSrcMidia, usePararSemMidia } from '../../_base/midia.ts';
import { ehQuaseBranca } from './claridade.ts';

export type ImagemCarregada = { src: string; proporcao: number; quaseBranca: boolean };

// null enquanto carrega ou sem imagem: a cena mostra só o texto. Arquivo que não abre para o render.
export function useImagem(caminho: string): ImagemCarregada | null {
  const src = caminho.trim() ? resolverSrcMidia(caminho.trim()) : '';
  const [imagem, setImagem] = useState<ImagemCarregada | null>(null);
  const parar = usePararSemMidia();
  const [espera] = useState(() => (src ? delayRender('imagem-do-ensaio') : null));
  useEffect(() => {
    if (!src) return;
    abrirImagem(src, (aberta) => setImagem({ src, proporcao: aberta.naturalWidth / aberta.naturalHeight || 1, quaseBranca: ehQuaseBranca(aberta) }), () => parar('a imagem', caminho));
  }, [src, caminho, parar]);
  // Só libera o quadro depois que a imagem já está desenhada na cena.
  useEffect(() => {
    if (imagem && espera !== null) continueRender(espera);
  }, [imagem, espera]);
  return imagem;
}
