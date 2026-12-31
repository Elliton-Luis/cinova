// As casas da rua, atrás da pista: cada uma com a sua cor, para o morador reconhecer o bairro.
import { random } from 'remotion';
import type { Cores } from '../comum/cores.ts';
import { contorno } from './traco.ts';

const PAREDES = ['#C97B5A', '#D9C49A', '#8FAE8B', '#86A7BD', '#C99A9E', '#D3A65F'];
const TELHADOS = ['#8E4A3A', '#A65D45', '#6E5A55'];
const PASSO = 176;
const LARGURA = 156;

function Casa({ c, x, i, luz }: { c: Cores; x: number; i: number; luz: number }) {
  const alto = 112 + random(`casa${i}`) * 62;
  const telhado = TELHADOS[i % TELHADOS.length];
  const laje = i % 3 === 2;
  const janela = (dx: number, y: number) => (
    <g key={`${dx}${y}`}>
      <rect x={dx} y={y} width={34} height={32} fill={c.vidro} {...contorno(c, 2.5)} />
      <rect x={dx} y={y} width={34} height={32} fill={c.luz} opacity={luz} />
      <path d={`M${dx + 17} ${y} v32`} stroke={c.tinta} strokeWidth={2.5} />
    </g>
  );
  return (
    <g transform={`translate(${x} 0)`}>
      <rect x={0} y={-alto} width={LARGURA} height={alto} fill={PAREDES[i % PAREDES.length]} {...contorno(c)} />
      {laje
        ? <rect x={-6} y={-alto - 16} width={LARGURA + 12} height={16} fill={telhado} {...contorno(c)} />
        : <path d={`M-10 ${-alto} L${LARGURA / 2} ${-alto - 48} L${LARGURA + 10} ${-alto} Z`} fill={telhado} {...contorno(c)} />}
      <rect x={24} y={-70} width={38} height={70} fill={telhado} {...contorno(c, 2.5)} />
      {janela(92, -70)}
      {alto > 148 ? [janela(24, -128), janela(92, -128)] : null}
    </g>
  );
}

export function Casario({ c, meia, escala, luz }: { c: Cores; meia: number; escala: number; luz: number }) {
  const n = Math.ceil((meia + 160) / (PASSO * escala)) * 2;
  return (
    <g>
      <g transform={`scale(${escala})`}>
        {Array.from({ length: n }, (_, i) => <Casa key={i} c={c} x={(i - n / 2) * PASSO + 10} i={i} luz={luz} />)}
      </g>
      {/* Um véu do céu afasta as casas: as máquinas continuam na frente. */}
      <rect x={-meia - 200} y={-260 * escala} width={(meia + 200) * 2} height={260 * escala} fill={c.ceu} opacity={0.12 + 0.16 * luz} style={{ mixBlendMode: 'multiply' }} />
    </g>
  );
}
