// O objeto que percorre o caminho quando o assunto não é entrega. Origem no meio da base.
import { traco } from '../desenhos/traco.tsx';
import type { Cores } from './cores.ts';
import type { TemaDoDesenho } from './parametros.ts';

type Props = { c: Cores; tema: Exclude<TemaDoDesenho, 'entrega'> };

const Maleta = ({ c }: { c: Cores }) => (
  <g>
    <path d="M-18 -68 V-82 H18 V-68" fill="none" {...traco(c, 7)} />
    <rect x={-48} y={-70} width={96} height={70} rx={14} fill={c.cor2} {...traco(c, 7)} />
    <circle cx={0} cy={-35} r={23} fill={c.branco} {...traco(c, 5)} />
    <path d="M-12 -35 H12 M0 -47 V-23" stroke={c.cor1} strokeWidth={9} strokeLinecap="round" />
  </g>
);

const Marcador = ({ c }: { c: Cores }) => (
  <g>
    <path d="M0 0 C-10 -20 -42 -34 -42 -60 C-42 -84 -24 -100 0 -100 C24 -100 42 -84 42 -60 C42 -34 10 -20 0 0 Z" fill={c.cor2} {...traco(c, 7)} />
    <circle cx={0} cy={-59} r={16} fill={c.branco} {...traco(c, 5)} />
  </g>
);

const Folha = ({ c }: { c: Cores }) => (
  <g>
    <path d="M-36 -92 H14 L38 -68 V0 H-36 Z" fill={c.branco} {...traco(c, 7)} />
    <path d="M14 -92 V-68 H38" fill={c.neutro} {...traco(c, 5)} />
    <rect x={-22} y={-58} width={46} height={11} rx={5} fill={c.cor1} />
    <path d="M-20 -32 H22 M-20 -16 H8" {...traco(c, 5)} />
  </g>
);

export function Objeto({ c, tema }: Props) {
  if (tema === 'saude') return <Maleta c={c} />;
  if (tema === 'servico') return <Marcador c={c} />;
  return <Folha c={c} />;
}
