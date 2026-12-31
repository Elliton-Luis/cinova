// O selo do produto: três linhas de agenda, a última marcada. Usa só as cores do tema.
import { useCena } from '../comum/palco.tsx';

export function Selo({ y, lado, q }: { y: number; lado: number; q: number }) {
  const { c, largura } = useCena();
  return (
    <svg width={lado} height={lado + 16} viewBox="0 0 100 107" style={{ position: 'absolute', left: (largura - lado) / 2, top: y, transform: `scale(${q})` }}>
      <rect x={0} y={7} width={100} height={100} rx={27} fill={c.sombra} />
      <rect x={0} y={0} width={100} height={100} rx={27} fill={c.cor1} />
      <rect x={20} y={23} width={60} height={12} rx={6} fill={c.sobreCor1} />
      <rect x={20} y={44} width={44} height={12} rx={6} fill={c.sobreCor1} />
      <rect x={20} y={65} width={24} height={12} rx={6} fill={c.sobreCor1} />
      <circle cx={70} cy={70} r={17} fill={c.cor2} stroke={c.sobreCor1} strokeWidth={4} />
      <path d="M62.500 70 L68 75.500 L78 64.500" fill="none" stroke={c.sobreCor1} strokeWidth={4.500} strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
