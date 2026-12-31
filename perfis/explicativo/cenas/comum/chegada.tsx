// O pacote do caminho termina a viagem sob o botão: o mesmo objeto do vídeo inteiro.
import { Certo, traco } from '../desenhos/traco.tsx';
import { Objeto } from './objeto.tsx';
import { useCena } from './palco.tsx';
import type { TemaDoDesenho } from './parametros.ts';
import { chegar, misto, suave } from './ritmo.ts';

export function Chegada({ y, toque, tema }: { y: number; toque: number; tema: TemaDoDesenho }) {
  const { c, largura, altura, t } = useCena();
  const x = misto(-80, largura / 2, suave(t, 0.1, toque));
  const salto = t < toque ? Math.abs(Math.sin(t * 9)) * 16 : 0;
  return (
    <svg width={largura} height={altura} style={{ position: 'absolute' }}>
      <path d={`M-20 ${y} H${largura + 20}`} stroke={c.neutro} strokeWidth={30} />
      <path d={`M-20 ${y} H${x}`} stroke={c.cor1} strokeWidth={30} />
      <path d={`M0 ${y} H${x}`} stroke={c.branco} strokeWidth={6} strokeDasharray="2 30" strokeLinecap="round" />
      <g transform={`translate(${x} ${y - 6 - salto})`}>
        {tema === 'entrega' ? (
          <g>
            <rect x={-50} y={-80} width={100} height={80} rx={10} fill={c.cor2} {...traco(c, 7)} />
            <rect x={-14} y={-80} width={28} height={42} fill={c.cor1} {...traco(c, 5)} />
            <path d="M-30 -20 H8" {...traco(c, 5)} />
          </g>
        ) : (
          <Objeto c={c} tema={tema} />
        )}
      </g>
      <Certo c={c} x={x + 66} y={y - 86} r={30} escala={chegar(t, toque, toque + 0.35)} />
    </svg>
  );
}
