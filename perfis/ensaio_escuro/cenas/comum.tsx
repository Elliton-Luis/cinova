import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { calcularEntradaDosElementos, type ElementoDaCena, type PalavraDaCena } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { useFontesPerfis } from '../../_base/fontes.ts';
import { CLAMP, useLegendas, useTemaPerfil } from '../../_base/params.ts';
import { TextoQueSobe } from './mascara.tsx';

const SUAVE = Easing.bezier(0.22, 1, 0.36, 1);
const PRAZO_DO_COMECO_S = 0.3;

// Numa cena que entra em movimento, o que é do começo já vem junto com ela.
export const ContextoComecoPronto = createContext(false);

// De 0 a 1 a partir de `inicio`. Se a cena acaba antes, a entrada anda mais depressa e termina nela.
export function useEntrada() {
  const quadro = useCurrentFrame();
  const { durationInFrames, fps } = useVideoConfig();
  const comecoPronto = useContext(ContextoComecoPronto);
  return (inicio: number, duracao = 12): number => {
    if (comecoPronto && inicio <= Math.floor(PRAZO_DO_COMECO_S * fps)) return 1;
    const fim = Math.min(inicio + duracao, durationInFrames - 1);
    return interpolate(quadro, [Math.min(inicio, fim - 1), fim], [0, 1], { ...CLAMP, easing: SUAVE });
  };
}

// Área útil. Com legenda, a parte de baixo fica livre; sem ela, o conteúdo fica no centro da tela.
export function useTela() {
  const { width, height } = useVideoConfig();
  const legendas = useLegendas();
  const deitado = width > height;
  const u = Math.min(width, height) / 1080;
  const [lado, topo, base] = deitado
    ? [110, 100, legendas ? 200 : 60]
    : [70, legendas ? 200 : 150, legendas ? 560 : 150];
  const area = { left: lado * u, top: topo * u, width: width - 2 * lado * u, height: height - (topo + base) * u };
  // Menor letra: `minimo` para o texto, `pequeno` para rótulo e crédito.
  const [minimo, pequeno] = deitado ? [30 * u, 24 * u] : [36 * u, 28 * u];
  return { u, deitado, legendas, largura: width, altura: height, area, minimo, pequeno };
}

export function useEntradas(
  elementos: ElementoDaCena[],
  palavras: PalavraDaCena[],
  duracao: number,
): number[] {
  const { fps } = useVideoConfig();
  // Elemento vazio não conta, mesmo sendo do começo. A imagem leva o seu arquivo como texto.
  const semVazios = elementos.map((e) => ({ ...e, noComeco: e.noComeco && e.texto.trim() !== '' }));
  return calcularEntradaDosElementos(semVazios, palavras, { duracao, fps });
}

// De 1 a 0 perto de `quadro`: quanto um elemento sozinho ainda ocupa o centro antes de o par chegar.
export function useAindaSozinho(quadroDoPar: number): number {
  const quadro = useCurrentFrame();
  const { fps } = useVideoConfig();
  return interpolate(quadro, [quadroDoPar - Math.round(0.6 * fps), quadroDoPar + Math.round(0.2 * fps)], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
}

export const Surge: React.FC<{ em: number; children: ReactNode; style?: CSSProperties; subida?: number }> = ({
  em,
  children,
  style,
  subida = 0,
}) => {
  const e = useEntrada()(em);
  const { u } = useTela();
  return <div style={{ ...style, opacity: e, transform: `translateY(${(1 - e) * subida * u}px)` }}>{children}</div>;
};

// Quase preto, com um brilho dourado leve no alto.
export const Fundo: React.FC = () => {
  const tema = useTemaPerfil();
  return (
    <AbsoluteFill style={{ backgroundColor: tema.fundo }}>
      <AbsoluteFill style={{ background: 'radial-gradient(ellipse at 50% 35%, rgba(212,168,87,.08) 0%, rgba(12,11,10,0) 68%)' }} />
    </AbsoluteFill>
  );
};

// Fundo do perfil e a área útil, com o conteúdo ao centro.
export const Cena: React.FC<{ children: ReactNode; atras?: ReactNode; style?: CSSProperties }> = ({
  children,
  atras,
  style,
}) => {
  useFontesPerfis();
  const tema = useTemaPerfil();
  const { area } = useTela();
  return (
    <AbsoluteFill style={{ color: tema.texto, overflow: 'hidden' }}>
      <Fundo />
      {atras}
      <div
        style={{
          position: 'absolute',
          ...area,
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'center',
          alignItems: 'center',
          textAlign: 'center',
          overflowWrap: 'anywhere',
          ...style,
        }}
      >
        {children}
      </div>
    </AbsoluteFill>
  );
};

export const Chapeu: React.FC<{ texto: string; em: number; largura: number }> = ({ texto, em, largura }) => {
  const tema = useTemaPerfil();
  const { u, pequeno } = useTela();
  if (!texto) return null;
  // Texto longo diminui a letra até o mínimo do rótulo; depois quebra a linha.
  const tamanho = Math.max(pequeno, Math.min(28 * u, largura / (texto.length * 0.88)));
  return (
    <Surge em={em} style={{ fontFamily: tema.fonte_chapeu, fontWeight: 600, fontSize: tamanho, lineHeight: 1.4, letterSpacing: '0.2em', textTransform: 'uppercase', color: tema.destaque, marginBottom: 20 * u, maxWidth: largura }}>
      <TextoQueSobe texto={texto} em={em} />
    </Surge>
  );
};
