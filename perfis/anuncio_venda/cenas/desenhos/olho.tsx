// O olho que para e olha, com as perguntas em volta.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { contraste } from '../comum/paleta.ts';
import { mola, useQuadro } from '../comum/quadro.ts';
import { CONTORNO, Letreiro } from './traco.tsx';

const PERGUNTAS = [
  { x: 110, y: 90, giro: -14, cor: 'vermelho' },
  { x: 790, y: 90, giro: 14, cor: 'vermelho' },
  { x: 450, y: 560, giro: -6, cor: 'verde' },
] as const;

export function Olho() {
  const { quadro, fps } = useQuadro();
  const { COR } = usePaleta();
  const t = quadro / fps;
  // Pisca uma vez a cada 1,4 s.
  const fase = (t % 1.4) / 1.4;
  const aberto = fase > 0.9 ? Math.abs(fase - 0.95) / 0.05 : 1;
  const olhar = Math.sin(t * 2.6) * 46;
  const contorno = `M80 310 Q450 ${310 - 270 * aberto} 820 310 Q450 ${310 + 270 * aberto} 80 310 Z`;
  return (
    <g>
      {Array.from({ length: 7 }, (_, i) => (
        <path key={i} d={`M${171 + i * 93} ${310 - 150 * aberto * (1 - ((i - 3) / 4) ** 2)} l${(i - 3) * 14} -62`} {...CONTORNO} strokeWidth={16} />
      ))}
      <clipPath id="vista-do-olho">
        <path d={contorno} />
      </clipPath>
      <path d={contorno} fill={COR.branco} />
      <g clipPath="url(#vista-do-olho)">
        <circle cx={450 + olhar} cy={310} r={118} fill={COR.verde} {...CONTORNO} />
        <circle cx={450 + olhar} cy={310} r={58} fill={COR.tinta} />
        <circle cx={486 + olhar} cy={272} r={24} fill={COR.branco} />
      </g>
      <path d={contorno} fill="none" {...CONTORNO} strokeWidth={14} />
      {PERGUNTAS.map((p, i) => (
        <g key={i} transform={`translate(${p.x} ${p.y + Math.sin(t * 3 + i) * 12}) rotate(${p.giro}) scale(${mola(quadro, fps, fps * (0.4 + i * 0.3))})`}>
          <circle r={66} fill={COR[p.cor]} {...CONTORNO} />
          <Letreiro texto="?" x={0} y={2} largura={90} tamanho={104} cor={contraste(COR[p.cor], COR.creme) >= 3 ? COR.creme : COR.tinta} />
        </g>
      ))}
    </g>
  );
}
