// Cabeçalho da conversa: o sino que toca e o contador de mensagens novas.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { sobre } from '../comum/paleta.ts';
import { useQuadro } from '../comum/quadro.ts';
import { CONTORNO, Letreiro } from './traco.tsx';

export function Sino({ largura, novas, desde }: { largura: number; novas: number; desde: number }) {
  const { fps } = useQuadro();
  const { COR } = usePaleta();
  const toca = desde >= 0 && desde < fps * 0.5 ? Math.sin(desde * 1.5) * 16 * (1 - desde / (fps * 0.5)) : 0;
  const salto = desde >= 0 && desde < 8 ? 1 + 0.35 * (1 - desde / 8) : 1;
  return (
    <svg width={largura} height={196} viewBox={`${-largura / 2} 0 ${largura} 196`} style={{ position: 'absolute', top: 0 }}>
      <path d={`M${-largura / 2} 0 h${largura} v188 h${-largura} z`} fill={COR.amarelo} {...CONTORNO} />
      <g transform={`rotate(${toca} 0 74)`}>
        <path d="M-44 144 q12 -12 12 -38 q0 -40 32 -40 t32 40 q0 26 12 38 z" fill={sobre(COR.amarelo)} {...CONTORNO} />
        <circle cy={158} r={11} fill={sobre(COR.amarelo)} />
        <circle cy={64} r={8} fill={sobre(COR.amarelo)} />
      </g>
      {novas > 0 ? (
        <g transform={`translate(64 90) scale(${salto})`}>
          <circle r={40} fill={COR.vermelho} {...CONTORNO} strokeWidth={6} />
          <Letreiro texto={String(novas)} x={0} y={2} largura={52} tamanho={58} cor={sobre(COR.vermelho)} />
        </g>
      ) : null}
    </svg>
  );
}
