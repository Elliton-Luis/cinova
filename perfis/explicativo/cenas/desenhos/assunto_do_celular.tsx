// O que o celular mostra em cada `tema_do_desenho`: o quadro da tela, o ícone do botão e os 2 cartões.
import type { Cores } from '../comum/cores.ts';
import type { TemaDoDesenho } from '../comum/parametros.ts';
import { traco } from './traco.tsx';

type Icone = 'sacola' | 'envelope' | 'coracao' | 'agenda' | 'balao' | 'pasta';

export const CARTOES: Record<TemaDoDesenho, [Icone, Icone]> = {
  entrega: ['sacola', 'envelope'],
  saude: ['coracao', 'agenda'],
  servico: ['balao', 'agenda'],
  documento: ['pasta', 'envelope'],
};

export function IconeDoCartao({ c, icone }: { c: Cores; icone: Icone }) {
  if (icone === 'sacola') {
    return (
      <g>
        <path d="M-30 -14 H30 L36 36 H-36 Z" fill={c.cor1} {...traco(c)} />
        <path d="M-16 -12 V-22 C-16 -42 16 -42 16 -22 V-12" fill="none" {...traco(c)} />
      </g>
    );
  }
  if (icone === 'envelope') {
    return (
      <g>
        <path d="M-34 -22 H34 V28 H-34 Z" fill={c.cor2} {...traco(c)} />
        <path d="M-34 -22 L0 6 L34 -22" fill="none" {...traco(c)} />
      </g>
    );
  }
  if (icone === 'coracao') return <path d="M0 34 C-24 18 -40 2 -40 -14 C-40 -38 -10 -42 0 -20 C10 -42 40 -38 40 -14 C40 2 24 18 0 34 Z" fill={c.cor1} {...traco(c)} />;
  if (icone === 'agenda') {
    return (
      <g>
        <rect x={-34} y={-30} width={68} height={62} rx={10} fill={c.branco} {...traco(c)} />
        <path d="M-34 -10 V-20 Q-34 -30 -24 -30 H24 Q34 -30 34 -20 V-10 Z" fill={c.cor2} {...traco(c)} />
        <path d="M-16 -38 V-24 M16 -38 V-24" {...traco(c)} />
        <path d="M-12 12 L-3 21 L14 3" fill="none" {...traco(c)} />
      </g>
    );
  }
  if (icone === 'balao') {
    return (
      <g>
        <path d="M-38 -30 H38 V20 H-4 L-24 36 V20 H-38 Z" fill={c.cor1} {...traco(c)} />
        {[-18, 0, 18].map((x) => (
          <circle key={x} cx={x} cy={-5} r={6} fill={c.branco} />
        ))}
      </g>
    );
  }
  return (
    <g>
      <path d="M-36 -28 H-10 L2 -16 H36 V30 H-36 Z" fill={c.cor1} {...traco(c)} />
      <path d="M-36 -2 H36" fill="none" {...traco(c)} />
    </g>
  );
}

// Dentro do quadro claro da tela: x de -84 a 84, y de -354 a -212.
export function QuadroDaTela({ c, tema }: { c: Cores; tema: TemaDoDesenho }) {
  if (tema === 'entrega') {
    return (
      <g>
        <path d="M-42 -302 L0 -322 L42 -302 L0 -282 Z" fill={c.papelao} {...traco(c, 5)} />
        <path d="M-42 -302 V-252 L0 -232 V-282 Z" fill={c.cor2} {...traco(c, 5)} />
        <path d="M42 -302 V-252 L0 -232 V-282 Z" fill={c.cor2Escura} {...traco(c, 5)} />
      </g>
    );
  }
  if (tema === 'saude') {
    return (
      <g>
        <circle cx={0} cy={-283} r={52} fill={c.branco} {...traco(c, 5)} />
        <path d="M-12 -315 H12 V-295 H32 V-271 H12 V-251 H-12 V-271 H-32 V-295 H-12 Z" fill={c.cor2} {...traco(c, 5)} />
      </g>
    );
  }
  if (tema === 'documento') {
    return (
      <g>
        <path d="M-40 -336 H18 L40 -314 V-230 H-40 Z" fill={c.branco} {...traco(c, 5)} />
        <path d="M18 -336 V-314 H40" fill={c.neutro} {...traco(c, 5)} />
        <path d="M-22 -298 H22 M-22 -278 H22 M-22 -258 H4" {...traco(c, 6)} />
      </g>
    );
  }
  return (
    <g>
      <path d="M-52 -328 H52 V-252 H2 L-24 -232 V-252 H-52 Z" fill={c.branco} {...traco(c, 5)} />
      <path d="M-22 -290 L-6 -274 L24 -306" fill="none" stroke={c.cor2} strokeWidth={11} strokeLinecap="round" strokeLinejoin="round" />
    </g>
  );
}

export function IconeDoBotao({ c, tema }: { c: Cores; tema: TemaDoDesenho }) {
  if (tema === 'entrega') {
    return (
      <g>
        <path d="M-22 -8 H-14 L-5 10 H18 L24 -6 H-10" fill="none" {...traco(c, 5)} />
        <circle cx={0} cy={18} r={4} fill={c.linha} />
        <circle cx={15} cy={18} r={4} fill={c.linha} />
      </g>
    );
  }
  if (tema === 'saude') return <path d="M-18 -12 H18 V16 H-18 Z M-18 -3 H18 M-8 -17 V-9 M8 -17 V-9" fill="none" {...traco(c, 5)} />;
  if (tema === 'documento') return <path d="M0 14 V-14 M-13 -2 L0 -15 L13 -2" fill="none" {...traco(c, 6)} />;
  return <path d="M-16 1 L-4 12 L18 -11" fill="none" {...traco(c, 6)} />;
}
