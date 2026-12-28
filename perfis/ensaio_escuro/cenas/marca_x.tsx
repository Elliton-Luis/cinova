import { AbsoluteFill } from 'remotion';
import { useTemaPerfil } from '../../_base/params.ts';
import { useEntrada, useTela } from './comum.tsx';

export type PropsMarca = { em: number; some: number | null };

const DURACAO_DOS_TRACOS = 20;
const TRACOS = [
  { de: [0.11, 0.15], meio: [0.34, 0.36, 0.53, 0.52], ate: [0.9, 0.89] },
  { de: [0.91, 0.12], meio: [0.7, 0.36, 0.41, 0.61], ate: [0.1, 0.9] },
];

// De 1 (X posto) a 0, depois de `quando_marca_some`.
function usePresenca(some: number | null): number {
  const saida = useEntrada()(some ?? 0, 15);
  return some === null ? 1 : 1 - saida;
}

export function useEscurecimento(marca: PropsMarca | null): number {
  const entrou = useEntrada()(marca?.em ?? 0, 10);
  const presenca = usePresenca(marca?.some ?? null);
  return marca ? entrou * presenca : 0;
}

type PropsDoDesenho = PropsMarca & { largura: number; altura: number; escuro: number };

export const MarcaX: React.FC<PropsDoDesenho> = ({ em, some, largura, altura, escuro }) => {
  const tema = useTemaPerfil();
  const { u } = useTela();
  const andado = useEntrada()(em, DURACAO_DOS_TRACOS);
  const presenca = usePresenca(some);
  const ponto = (x: number, y: number) => `${x * largura} ${y * altura}`;
  return (
    <AbsoluteFill style={{ background: `rgba(6,4,4,${escuro * 0.5})` }}>
      <svg width={largura} height={altura} style={{ display: 'block', opacity: presenca }}>
        {TRACOS.map(({ de, meio, ate }, i) => {
          const parte = Math.min(1, Math.max(0, andado * TRACOS.length - i));
          return (
            <path key={i} d={`M${ponto(de[0], de[1])} C ${ponto(meio[0], meio[1])}, ${ponto(meio[2], meio[3])}, ${ponto(ate[0], ate[1])}`} fill="none" stroke={tema.destaque_secundario ?? tema.destaque} strokeWidth={20 * u} strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - parte} opacity={parte > 0 ? 0.92 : 0} />
          );
        })}
      </svg>
    </AbsoluteFill>
  );
};
