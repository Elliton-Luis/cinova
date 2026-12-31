// Loja com toldo listrado: a porta abre, a luz aparece e a placa balança.
import { chegar, limitar, suave } from '../comum/ritmo.ts';
import { Certo, Grupo, Planta, traco, type PropsDesenho } from './traco.tsx';

function Vitrine({ c, x }: { c: PropsDesenho['c']; x: number }) {
  return (
    <Grupo x={x}>
      <rect x={-64} y={-226} width={128} height={156} rx={10} fill={c.cor1Clara} {...traco(c)} />
      <rect x={-44} y={-136} width={40} height={52} rx={6} fill={c.cor2} {...traco(c, 5)} />
      <circle cx={28} cy={-112} r={28} fill={c.papelao} {...traco(c, 5)} />
      <path d="M-64 -84 H64 M-40 -206 L-20 -226" {...traco(c, 5)} />
      <rect x={-76} y={-72} width={152} height={18} rx={6} fill={c.neutroEscuro} {...traco(c, 5)} />
    </Grupo>
  );
}

function Toldo({ c }: Pick<PropsDesenho, 'c'>) {
  return (
    <g>
      {Array.from({ length: 8 }, (_, i) => {
        const x = -256 + i * 64;
        return <path key={i} d={`M${x} -336 H${x + 64} V-278 C${x + 64} -238 ${x} -238 ${x} -278 Z`} fill={i % 2 ? c.branco : c.cor2} {...traco(c)} />;
      })}
    </g>
  );
}

export function Loja({ c, t }: PropsDesenho) {
  const abre = suave(t, 0.45, 1.2);
  const balanco = t > 1.2 && t < 2.6 ? Math.sin((t - 1.2) * 9) * 10 * (1 - limitar((t - 1.2) / 1.4)) : 0;
  return (
    <g>
      <rect x={-240} y={-348} width={480} height={348} rx={8} fill={c.branco} {...traco(c)} />
      <rect x={-262} y={-432} width={524} height={96} rx={20} fill={c.cor1} {...traco(c)} />
      <circle cx={0} cy={-384} r={38} fill={c.branco} {...traco(c)} />
      <path d="M-18 -390 H18 L22 -364 H-22 Z" fill={c.cor2} {...traco(c, 5)} />
      <path d="M-9 -388 V-396 C-9 -408 9 -408 9 -396 V-388" fill="none" {...traco(c, 5)} />
      <rect x={-156} y={-391} width={90} height={14} rx={7} fill={c.branco} />
      <rect x={66} y={-391} width={90} height={14} rx={7} fill={c.branco} />
      <Vitrine c={c} x={-148} />
      <Vitrine c={c} x={148} />
      <rect x={-60} y={-228} width={120} height={228} fill={c.cor2Clara} {...traco(c)} />
      <path d={`M-60 -228 L${60 - 92 * abre} ${-228 + 16 * abre} V${-16 * abre} L-60 0 Z`} fill={c.cor1Escura} {...traco(c)} />
      <circle cx={42 - 92 * abre} cy={-112} r={8} fill={c.branco} {...traco(c, 4)} />
      <Grupo x={0} y={-262} giro={balanco}>
        <path d="M-22 20 L0 0 L22 20" fill="none" {...traco(c, 4)} />
        <rect x={-38} y={20} width={76} height={34} rx={8} fill={c.branco} {...traco(c, 5)} />
        <circle cx={0} cy={37} r={7} fill={c.cor1} />
      </Grupo>
      <Toldo c={c} />
      <Planta c={c} x={-268} />
      <Planta c={c} x={268} />
      <Certo c={c} x={250} y={-440} r={34} escala={chegar(t, 1.35, 1.75)} />
    </g>
  );
}
