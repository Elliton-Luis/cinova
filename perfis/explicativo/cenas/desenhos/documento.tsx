// Ficha conferida item por item e carimbada.
import { chegar, misto, suave } from '../comum/ritmo.ts';
import { Grupo, traco, type PropsDesenho } from './traco.tsx';

const LINHAS = [-336, -268, -200, -132];

function Ficha({ c, t }: PropsDesenho) {
  return (
    <g>
      <rect x={-168} y={-448} width={336} height={448} rx={28} fill={c.cor1} {...traco(c)} />
      <rect x={-142} y={-412} width={284} height={388} rx={10} fill={c.branco} {...traco(c)} />
      <path d="M-58 -456 H-30 C-30 -488 30 -488 30 -456 H58 V-412 H-58 Z" fill={c.cor2} {...traco(c)} />
      <circle cx={0} cy={-453} r={9} fill={c.branco} {...traco(c, 5)} />
      {LINHAS.map((y, i) => {
        const marca = chegar(t, 0.25 + i * 0.24, 0.45 + i * 0.24);
        return (
          <g key={y}>
            <rect x={-114} y={y - 22} width={44} height={44} rx={10} fill={c.cor1Clara} {...traco(c, 5)} />
            <path d={`M-106 ${y + 1} L-94 ${y + 13} L-70 ${y - 18}`} fill="none" stroke={c.branco === c.fundo ? c.linha : c.cor1} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" strokeDasharray="60" strokeDashoffset={60 * (1 - marca)} opacity={marca > 0 ? 1 : 0} />
            <rect x={-48} y={y - 16} width={i % 2 ? 128 : 158} height={13} rx={6} fill={c.neutroEscuro} />
            <rect x={-48} y={y + 6} width={i % 2 ? 90 : 72} height={13} rx={6} fill={c.neutro} />
          </g>
        );
      })}
    </g>
  );
}

const Carimbo = ({ c }: Pick<PropsDesenho, 'c'>) => (
  <g>
    <ellipse cx={0} cy={-122} rx={40} ry={30} fill={c.cor2} {...traco(c)} />
    <path d="M-20 -100 L-28 -44 H28 L20 -100 Z" fill={c.cor2Escura} {...traco(c)} />
    <rect x={-52} y={-46} width={104} height={30} rx={8} fill={c.cor2} {...traco(c)} />
    <rect x={-46} y={-16} width={92} height={16} rx={5} fill={c.escuro} {...traco(c)} />
  </g>
);

export function Documento({ c, t }: PropsDesenho) {
  const sobe = suave(t, 1.25, 1.7);
  const desce = suave(t, 1.7, 1.95);
  const volta = suave(t, 2.15, 2.75);
  // Sai da almofada, sobe, bate na ficha e volta.
  const x = misto(misto(234, 80, sobe), 234, volta);
  const y = misto(misto(misto(-16, -240, sobe), -76, desce), -16, volta);
  const marca = chegar(t, 1.93, 2.05);
  return (
    <g>
      <Ficha c={c} t={t} />
      {marca > 0 ? (
        <Grupo x={80} y={-92} giro={-14} escala={misto(1.35, 1, marca)}>
          <circle r={58} fill="none" stroke={c.branco === c.fundo ? c.linha : c.cor2Escura} strokeWidth={10} />
          <circle r={42} fill="none" stroke={c.branco === c.fundo ? c.linha : c.cor2Escura} strokeWidth={4} />
          <path d="M-22 2 L-6 18 L24 -16" fill="none" stroke={c.branco === c.fundo ? c.linha : c.cor2Escura} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />
        </Grupo>
      ) : null}
      <g>
        <path d="M-290 -130 H-240 L-226 -112 H-190 V0 H-290 Z" fill={c.cor1Escura} {...traco(c)} />
        <rect x={-278} y={-116} width={76} height={60} rx={4} fill={c.branco} {...traco(c, 5)} />
        <rect x={-294} y={-88} width={120} height={88} rx={10} fill={c.cor1} {...traco(c)} />
        <rect x={-264} y={-60} width={60} height={22} rx={6} fill={c.branco} {...traco(c, 5)} />
      </g>
      <rect x={180} y={-16} width={108} height={16} rx={6} fill={c.neutroEscuro} {...traco(c)} />
      <Grupo x={x} y={y}>
        <Carimbo c={c} />
      </Grupo>
    </g>
  );
}
