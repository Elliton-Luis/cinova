import { Fragment, type ReactNode } from 'react';
import { useVideoConfig } from 'remotion';
import { useEntrada } from './comum.tsx';

const SUBIDA_MAXIMA_S = 0.6;
// Folga do recorte para acentos, pernas das letras e sombra.
const FOLGA_DO_RECORTE = 'inset(-0.28em -0.12em -0.24em -0.12em)';

export function useQuadrosDaSubida(): number {
  const { fps } = useVideoConfig();
  return Math.floor(SUBIDA_MAXIMA_S * fps);
}

// Sobe de trás de uma máscara. Parada, não tem recorte: nenhuma letra fica cortada.
export const Mascara: React.FC<{ progresso: number; children: ReactNode }> = ({ progresso, children }) => (
  <span style={{ display: 'inline-block', maxWidth: '100%', clipPath: progresso < 1 ? FOLGA_DO_RECORTE : undefined }}>
    <span style={{ display: 'inline-block', maxWidth: '100%', opacity: progresso > 0 ? 1 : 0, transform: `translateY(calc(${1 - progresso} * (100% + 0.4em)))` }}>
      {children}
    </span>
  </span>
);

// Uma máscara por palavra: cada linha do texto sobe junta, sem medir onde ela quebra.
export const TextoQueSobe: React.FC<{ texto: string; em: number }> = ({ texto, em }) => {
  const duracao = useQuadrosDaSubida();
  const progresso = useEntrada()(em, duracao);
  return (
    <>
      {texto.split(/\s+/).filter(Boolean).map((palavra, i) => (
        <Fragment key={i}>
          {i > 0 ? ' ' : null}
          <Mascara progresso={progresso}>{palavra}</Mascara>
        </Fragment>
      ))}
    </>
  );
};
