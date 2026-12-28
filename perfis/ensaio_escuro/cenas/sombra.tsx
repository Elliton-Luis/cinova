// Leitura sobre obra em tela cheia: degradê largo que parte da borda, sem caixa atrás do texto.
import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill } from 'remotion';
import { useEntrada, useTela } from './comum.tsx';

const tinta = (a: number): string => `rgba(12,11,10,${a})`;
const VEU_DA_OBRA = 0.05;
// Onde o texto fica, o degradê é forte o bastante para o dourado e o vermelho sobre obra branca.
const DA_ESQUERDA = `linear-gradient(90deg, ${tinta(0.93)} 0%, ${tinta(0.91)} 43%, ${tinta(0.5)} 56%, ${tinta(0)} 74%)`;
const SUMICO_EM_PE = 140;
const SUMICO_DA_BASE = 120; // mais curto: a obra acima do texto continua à vista
const NA_BASE_EM_PE = 0.25; // a faixa da legenda já tem a caixa dela

type PropsSombra = { em: number | null }; // quadro do primeiro texto; null numa cena sem texto

// O escurecimento entra junto com o texto: nunca há uma área escura vazia.
function useEscurecido(em: number | null): number {
  const entrada = useEntrada();
  return em === null ? 0 : entrada(em, 14);
}

export const Sombra: React.FC<PropsSombra> = ({ em }) => {
  const { deitado } = useTela();
  const e = useEscurecido(em);
  return (
    <AbsoluteFill style={{ opacity: e }}>
      <AbsoluteFill style={{ backgroundColor: tinta(VEU_DA_OBRA) }} />
      {deitado ? <AbsoluteFill style={{ background: DA_ESQUERDA }} /> : null}
    </AbsoluteFill>
  );
};

export function useColunaSobreObra(): { largura: number; lugar: CSSProperties } {
  const { u, deitado, altura, area } = useTela();
  const largura = deitado ? area.width * 0.4 : area.width - 60 * u;
  return {
    largura,
    lugar: { position: 'absolute', left: area.left + 30 * u, bottom: altura - area.top - area.height + 30 * u, width: largura, textAlign: 'left' },
  };
}

// Degradê que parte da base e acompanha a altura da coluna: usado quando o texto cresce para cima.
const SombraEmPe: React.FC<PropsSombra & { alcance: number }> = ({ em, alcance }) => {
  const { u, largura } = useTela();
  const { lugar } = useColunaSobreObra();
  const e = useEscurecido(em);
  const sumico = alcance * u;
  const abaixo = Number(lugar.bottom);
  return (
    <div style={{ position: 'absolute', zIndex: -1, opacity: e, left: -Number(lugar.left), width: largura, top: -sumico, bottom: -abaixo, background: `linear-gradient(0deg, ${tinta(NA_BASE_EM_PE)} 0px, ${tinta(0.91)} ${abaixo}px, ${tinta(0.91)} calc(100% - ${sumico}px), ${tinta(0)} 100%)` }} />
  );
};

// `daBase` escurece só a parte de baixo também em 16:9, para a obra continuar à vista.
type PropsColuna = PropsSombra & { children: ReactNode; style?: CSSProperties; daBase?: boolean };

export const ColunaSobreObra: React.FC<PropsColuna> = ({ em, children, style, daBase = false }) => {
  const { deitado } = useTela();
  const { lugar } = useColunaSobreObra();
  return (
    <div style={{ ...lugar, zIndex: 0, display: 'flex', flexDirection: 'column', alignItems: 'flex-start', ...style }}>
      {deitado && !daBase ? null : <SombraEmPe em={em} alcance={daBase ? SUMICO_DA_BASE : SUMICO_EM_PE} />}
      {children}
    </div>
  );
};
