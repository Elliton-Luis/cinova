// Moedas que caem nas pilhas, com as cédulas atrás.
import { chegar, misto, suave } from '../comum/ritmo.ts';
import { Certo, Grupo, traco, type PropsDesenho } from './traco.tsx';

const PILHAS = [
  { x: -176, moedas: 4, comeca: 0.2 },
  { x: 176, moedas: 4, comeca: 0.45 },
  { x: 0, moedas: 6, comeca: 0.7 },
];
const ALTURA = 34;

function Moeda({ c, y, topo }: { c: PropsDesenho['c']; y: number; topo: boolean }) {
  return (
    <g transform={`translate(0 ${y})`}>
      <path d="M-74 -34 V-10 C-74 16 74 16 74 -10 V-34 Z" fill={c.cor2Escura} {...traco(c)} />
      <ellipse cx={0} cy={-34} rx={74} ry={24} fill={c.cor2} {...traco(c)} />
      {topo ? <ellipse cx={0} cy={-34} rx={42} ry={12} fill={c.cor2Clara} {...traco(c, 4)} /> : null}
    </g>
  );
}

function Cedula({ c, y, giro }: { c: PropsDesenho['c']; y: number; giro: number }) {
  return (
    <Grupo y={y} giro={giro}>
      <rect x={-216} y={-104} width={432} height={208} rx={18} fill={c.cor1} {...traco(c)} />
      <rect x={-190} y={-80} width={380} height={160} rx={10} fill={c.cor1Clara} {...traco(c, 5)} />
      <circle cx={0} cy={0} r={52} fill={c.branco} {...traco(c, 5)} />
      <circle cx={-138} cy={0} r={18} fill={c.cor1} />
      <circle cx={138} cy={0} r={18} fill={c.cor1} />
    </Grupo>
  );
}

export function Dinheiro({ c, t }: PropsDesenho) {
  const abre = suave(t, 0.1, 0.8);
  return (
    <g>
      <Cedula c={c} y={-272} giro={misto(-4, -10, abre)} />
      <Cedula c={c} y={-266} giro={misto(2, 6, abre)} />
      {PILHAS.map(({ x, moedas, comeca }) => (
        <Grupo key={x} x={x}>
          {Array.from({ length: moedas }, (_, i) => {
            // As duas de cima caem; as outras já estão na pilha.
            const ordem = i - (moedas - 2);
            const caiu = ordem < 0 || t <= 0 ? 1 : suave(t, comeca + ordem * 0.3, comeca + ordem * 0.3 + 0.45);
            if (ordem >= 0 && t > 0 && caiu <= 0) return null;
            return <Moeda key={i} c={c} y={-i * ALTURA - (1 - caiu) * 220} topo={i === moedas - 1} />;
          })}
        </Grupo>
      ))}
      <Certo c={c} x={208} y={-398} r={38} escala={chegar(t, 1.7, 2.1)} />
    </g>
  );
}
