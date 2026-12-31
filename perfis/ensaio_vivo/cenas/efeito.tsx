// Carrega as imagens, monta o efeito uma vez e desenha o quadro de cada instante.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cancelRender, continueRender, delayRender, useCurrentFrame, useVideoConfig } from 'remotion';
import { abrirImagem, usePararSemMidia } from '../../_base/midia.ts';
import { liberarTelaGl } from '../efeitos/base/gl.ts';
import type { Desenho, Efeito, Params } from '../efeitos/tipos.ts';
import type { PontoDeCamera } from '../parametros.ts';
import { LARGURA_DO_QUADRO } from './camera.ts';
import { estiloDaPintura } from './palco.tsx';

type Props = {
  efeito: Efeito; altura: number; imagem: string; recorte?: string; fundo?: string;
  params: Params; camera: PontoDeCamera[]; inicio: number; fim: number; duracao: number;
};

const abrir = (src: string): Promise<HTMLImageElement> => new Promise((pronto, falhou) => abrirImagem(src, pronto, () => falhou(new Error(src))));

export const TelaDoEfeito: React.FC<Props> = ({ efeito, altura, imagem, recorte, fundo, params, camera, inicio, fim, duracao }) => {
  const quadro = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [desenho, setDesenho] = useState<{ desenhar: Desenho } | null>(null);
  const [espera] = useState(() => delayRender('efeito-do-quadro', { timeoutInMilliseconds: 90_000 }));
  const parar = usePararSemMidia();
  const chave = JSON.stringify([efeito.nome, altura, imagem, recorte, fundo, params, camera]);
  useEffect(() => {
    void Promise.all([imagem, recorte, fundo].map((src) => (src ? abrir(src) : undefined))).then(([obra, figura, atras]) => {
      const recursos = { canvas: canvas.current!, largura: LARGURA_DO_QUADRO, altura: canvas.current!.height, imagem: obra!, recorte: figura, fundo: atras, proporcao_da_tela: width / height, params, camera };
      try {
        setDesenho({ desenhar: efeito.montar!(recursos) });
      } catch (erro) {
        // Sem isto o erro some na promessa, e o render só para no tempo limite.
        cancelRender(new Error(`O efeito "${efeito.nome}" falhou ao montar: ${(erro as Error).message}`));
      }
    }, (erro: Error) => parar('a imagem', erro.message));
    // `chave` resume o que o efeito lê.
  }, [chave]);
  useEffect(() => {
    const tela = canvas.current!;
    // Só depois da desmontagem de verdade: o modo estrito desmonta e monta o mesmo canvas.
    return () => queueMicrotask(() => { if (!tela.isConnected) liberarTelaGl(tela); });
  }, []);
  useLayoutEffect(() => {
    if (!desenho) return;
    const u = Math.min(1, Math.max(0, (quadro - inicio) / Math.max(1, fim - inicio)));
    // Cena curta aperta o efeito; cena longa não o estica além do ideal.
    const s = u * efeito.segundos_ideais + Math.max(0, quadro - fim) / fps;
    desenho.desenhar({ u, s, cena: quadro / Math.max(1, duracao - 1) });
    continueRender(espera);
  }, [desenho, quadro, inicio, fim, duracao, fps, efeito, espera]);
  return <canvas ref={canvas} width={LARGURA_DO_QUADRO} height={Math.round(altura)} style={estiloDaPintura(altura)} />;
};
