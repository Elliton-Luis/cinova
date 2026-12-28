// Camada do filme antigo por cima das cenas. A legenda e o nome do canal ficam fora dela.
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { calcularEscorrego, calcularLuz, calcularRespiro, type PedidoDoQuadro } from './defeitos_do_filme.ts';
import { SujeiraDoFilme } from './sujeira_do_filme.tsx';

const FAIXA_ENTRE_QUADROS_PX = 34; // numa tela de 1080 de altura
const PRETO_DO_FILME = 'rgb(10,8,6)';
const CLARO_DO_FILME_PARADO = 2.2;
const BORRAO = 'filme-borrao';

// Cor cinza com `multiply` ou `color-dodge` multiplica a imagem, sem levantar o preto como o branco faria.
function estiloDaLuz(luz: number): CSSProperties {
  const cinza = Math.round(255 * (luz < 1 ? luz : 1 - 1 / luz));
  return { backgroundColor: `rgb(${cinza},${cinza},${cinza})`, mixBlendMode: luz < 1 ? 'multiply' : 'color-dodge' };
}

// No escorregão, o mesmo quadro aparece de novo abaixo da faixa preta.
const Janela: React.FC<{ pedido: PedidoDoQuadro; children: ReactNode }> = ({ pedido, children }) => {
  const escorrego = calcularEscorrego(pedido);
  const faixa = (FAIXA_ENTRE_QUADROS_PX * pedido.altura) / 1080;
  const volta = pedido.altura + faixa;
  const desce = escorrego ? ((escorrego.px % volta) + volta) % volta : 0;
  return (
    <AbsoluteFill style={escorrego ? { transform: `translateY(${-desce}px)`, filter: escorrego.borrado ? `url(#${BORRAO})` : undefined } : undefined}>
      {escorrego?.borrado && (
        <svg width="0" height="0">
          <filter id={BORRAO} x="0" y="0" width="100%" height="200%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="0 17" result="borrada" />
            <feComposite in="SourceGraphic" in2="borrada" operator="arithmetic" k2="0.75" k3="0.25" />
          </filter>
        </svg>
      )}
      <AbsoluteFill>{children}</AbsoluteFill>
      {escorrego && (
        <>
          <div style={{ position: 'absolute', left: 0, right: 0, top: pedido.altura, height: faixa, backgroundColor: PRETO_DO_FILME }} />
          <AbsoluteFill style={{ top: volta }}>{children}</AbsoluteFill>
        </>
      )}
    </AbsoluteFill>
  );
};

export const FilmeAntigo: React.FC<{ forca: number; trocas: number[]; children: ReactNode }> = ({ forca, trocas, children }) => {
  const quadro = useCurrentFrame();
  const { fps, width, height, durationInFrames } = useVideoConfig();
  if (!forca) return <>{children}</>;
  const pedido = { quadro, total: durationInFrames, fps, largura: width, altura: height, forca, trocas };
  const respiro = calcularRespiro(pedido);
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ transform: `translate(${respiro.x.toFixed(2)}px, ${respiro.y.toFixed(2)}px) scale(${respiro.escala})` }}>
        <Janela pedido={pedido}>{children}</Janela>
      </AbsoluteFill>
      <AbsoluteFill style={estiloDaLuz(calcularLuz(pedido))} />
      <AbsoluteFill style={{ backgroundColor: `rgba(255,255,255,${(CLARO_DO_FILME_PARADO * forca) / 255})`, mixBlendMode: 'plus-lighter' }} />
      <SujeiraDoFilme pedido={pedido} />
    </AbsoluteFill>
  );
};
