// Celular com um produto; a mão toca no botão e o pedido sai confirmado.
import { chegar, limitar, misto, pulso, suave } from '../comum/ritmo.ts';
import { CARTOES, IconeDoBotao, IconeDoCartao, QuadroDaTela } from './assunto_do_celular.tsx';
import { Certo, Grupo, traco, type PropsDesenho } from './traco.tsx';

export const MAO = 'M-16 16 C-16 -5 16 -5 16 16 V84 C18 66 46 68 46 88 C50 74 74 80 74 98 C80 88 100 94 98 114 L94 156 C90 186 74 198 60 206 V228 H-16 V204 C-36 186 -52 164 -70 132 C-80 108 -56 96 -42 112 L-16 140 Z';

function Tela({ c, t, tema = 'entrega' }: PropsDesenho) {
  const aperto = 1 - pulso(t, 0.75, 1.1) * 0.12;
  return (
    <g>
      <rect x={-104} y={-448} width={208} height={402} rx={14} fill={c.branco} />
      <path d="M-104 -374 V-434 Q-104 -448 -90 -448 H90 Q104 -448 104 -434 V-374 Z" fill={c.cor1} />
      <circle cx={-72} cy={-404} r={13} fill={c.branco} />
      <rect x={-46} y={-411} width={86} height={14} rx={7} fill={c.branco} />
      <rect x={-84} y={-354} width={168} height={142} rx={16} fill={c.cor1Clara} {...traco(c, 5)} />
      <QuadroDaTela c={c} tema={tema} />
      <rect x={-84} y={-190} width={132} height={15} rx={7} fill={c.neutroEscuro} />
      <rect x={-84} y={-162} width={94} height={15} rx={7} fill={c.neutro} />
      <Grupo y={-102} escala={aperto}>
        <rect x={-84} y={-28} width={168} height={56} rx={28} fill={c.cor2} {...traco(c, 5)} />
        <IconeDoBotao c={c} tema={tema} />
      </Grupo>
    </g>
  );
}

function Cartao({ c, x, icone }: { c: PropsDesenho['c']; x: number; icone: (typeof CARTOES)['entrega'][number] }) {
  return (
    <Grupo x={x} y={-300}>
      <rect x={-62} y={-62} width={124} height={124} rx={30} fill={c.branco} {...traco(c)} />
      <IconeDoCartao c={c} icone={icone} />
    </Grupo>
  );
}

export function Celular({ c, t, tema = 'entrega' }: PropsDesenho) {
  const [esquerdo, direito] = CARTOES[tema];
  const vai = suave(t, 0.15, 0.8);
  const volta = suave(t, 1.15, 1.8);
  // Repouso ao lado, toque no botão e de volta.
  const x = misto(misto(158, 26, vai), 158, volta);
  const y = misto(misto(-196, -100, vai), -196, volta);
  const onda = limitar((t - 0.85) / 0.7);
  const selo = chegar(t, 1.1, 1.5);
  return (
    <g>
      <rect x={-124} y={-470} width={248} height={470} rx={44} fill={c.escuro} {...traco(c)} />
      <Tela c={c} t={t} tema={tema} />
      <rect x={-38} y={-462} width={76} height={9} rx={4} fill={c.neutroEscuro} />
      <rect x={-34} y={-30} width={68} height={8} rx={4} fill={c.neutroEscuro} />
      <Cartao c={c} x={-216} icone={esquerdo} />
      <Cartao c={c} x={216} icone={direito} />
      <Certo c={c} x={262} y={-354} r={30} escala={selo} />
      {onda > 0 && onda < 1 ? <circle cx={26} cy={-102} r={20 + 70 * onda} fill="none" stroke={c.cor2Escura} strokeWidth={10 * (1 - onda)} /> : null}
      <Grupo x={x} y={y} giro={-28} escala={0.82}>
        <rect x={-26} y={212} width={96} height={62} rx={14} fill={c.cor1} {...traco(c, 7)} />
        <path d={MAO} fill={c.branco} {...traco(c, 7)} />
        <path d="M16 84 V120 M46 88 V122 M74 98 V126" fill="none" {...traco(c, 7)} />
      </Grupo>
    </g>
  );
}
