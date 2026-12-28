import type { CSSProperties, ReactNode } from 'react';
import { AbsoluteFill, useVideoConfig } from 'remotion';
import { useContext } from 'react';
import { ContextoComecoDaCena, txt, type PropsCena } from '../../_base/params.ts';
import { ContextoComecoPronto, Fundo, useEntrada } from './comum.tsx';

const MODOS = ['direita', 'sobe', 'circulo'] as const;
type Modo = (typeof MODOS)[number];

const DURACAO_DO_DESLIZE_S = 0.65;
const DURACAO_DO_CIRCULO_S = 1.05;
const CENTRO_DO_CIRCULO = { x: 0.32, y: 0.6 };

function useEstiloDaEntrada(modo: Modo): CSSProperties {
  const { width, height, fps } = useVideoConfig();
  const segundos = modo === 'circulo' ? DURACAO_DO_CIRCULO_S : DURACAO_DO_DESLIZE_S;
  // Com a cena anterior segurada, o movimento começa quando esta aparece.
  const { atraso } = useContext(ContextoComecoDaCena);
  const e = useEntrada()(atraso, Math.round(segundos * fps));
  if (e >= 1) return {};
  if (modo === 'direita') return { transform: `translateX(${(1 - e) * width}px)` };
  if (modo === 'sobe') return { transform: `translateY(${(1 - e) * height}px)` };
  const [x, y] = [CENTRO_DO_CIRCULO.x * width, CENTRO_DO_CIRCULO.y * height];
  // O raio chega ao canto mais longe: no fim, o círculo cobre a tela nas duas proporções.
  const raio = Math.hypot(Math.max(x, width - x), Math.max(y, height - y));
  return { clipPath: `circle(${e * raio}px at ${x}px ${y}px)` };
}

const Movimento: React.FC<{ modo: Modo; children: ReactNode }> = ({ modo, children }) => {
  const estilo = useEstiloDaEntrada(modo);
  return (
    <AbsoluteFill>
      <Fundo />
      <AbsoluteFill style={estilo}>
        <ContextoComecoPronto.Provider value>{children}</ContextoComecoPronto.Provider>
      </AbsoluteFill>
    </AbsoluteFill>
  );
};

// `entrada="corte"` (o padrão) ou um valor desconhecido não mexem a cena.
export function comEntrada(Cena: React.FC<PropsCena>): React.FC<PropsCena> {
  return function CenaComEntrada(props) {
    const modo = MODOS.find((m) => m === txt(props.params, 'entrada'));
    if (!modo) return <Cena {...props} />;
    return (
      <Movimento modo={modo}>
        <Cena {...props} />
      </Movimento>
    );
  };
}
