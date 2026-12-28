import { createElement, useCallback, useContext, type ComponentProps, type ReactElement } from 'react';
import { cancelRender, Img, staticFile } from 'remotion';
import { ContextoCena } from './params.ts';

export function resolverSrcMidia(src: string): string {
  if (!src) return '';
  if (/^(https?:|data:|file:)/.test(src)) return src;
  return staticFile(src.replace(/^\/+/, ''));
}

// A primeira e mais 2, como o `maxRetries` padrão do <Img>.
export const TENTATIVAS_DE_MIDIA = 3;

export const esperarNovaTentativa = (tentativa: number): Promise<void> =>
  new Promise((pronto) => setTimeout(pronto, 500 * tentativa));

export function abrirImagem(src: string, aoAbrir: (imagem: HTMLImageElement) => void, aoDesistir: () => void, tentativa = 1): void {
  const carregando = new Image();
  carregando.onload = () => aoAbrir(carregando);
  carregando.onerror = () => {
    if (tentativa >= TENTATIVAS_DE_MIDIA) aoDesistir();
    else void esperarNovaTentativa(tentativa).then(() => abrirImagem(src, aoAbrir, aoDesistir, tentativa + 1));
  };
  carregando.src = src;
}

export type PararSemMidia = (tipo: 'a imagem' | 'a fonte', arquivo: string) => never;

/** Para o render: um quadro sem a mídia não pode ser gravado. */
export function usePararSemMidia(): PararSemMidia {
  const cena = useContext(ContextoCena);
  return useCallback<PararSemMidia>((tipo, arquivo) => {
    const onde = cena ? `Cena "${cena}": ` : '';
    return cancelRender(new Error(`${onde}não foi possível carregar ${tipo} "${arquivo}".`));
  }, [cena]);
}

/** <Img> do Remotion que, sem o arquivo, para o render com o erro acima. `arquivo` é o nome no erro. */
export function ImgObrigatoria({ arquivo, ...props }: ComponentProps<typeof Img> & { arquivo?: string }): ReactElement {
  const parar = usePararSemMidia();
  return createElement(Img, { ...props, onError: () => parar('a imagem', arquivo ?? String(props.src)) });
}
