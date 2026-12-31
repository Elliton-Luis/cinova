// Quem faz a ação: o toque do dedo no celular, a seta na janela. Os dois andam, afundam e soltam um anel.
import { useCena } from '../comum/palco.tsx';
import { chega, parte, pulso } from '../comum/ritmo.ts';

export type Ponto = { x: number; y: number; t: number };

// Posição na rota: cada trecho termina no instante do ponto, com freio longo.
export function posicaoNaRota(rota: Ponto[], t: number): { x: number; y: number } {
  let atual = rota[0];
  for (const ponto of rota.slice(1)) {
    const viagem = Math.min(0.6, ponto.t - atual.t);
    const q = chega(t, ponto.t - viagem, viagem);
    if (q <= 0) return atual;
    atual = { x: atual.x + (ponto.x - atual.x) * q, y: atual.y + (ponto.y - atual.y) * q, t: ponto.t };
  }
  return atual;
}

// Disco escuro e translúcido com aro branco: lê no palco, no branco e na cor 1.
function Toque({ aperto, cor, contorno }: { aperto: number; cor: string; contorno: string }) {
  return (
    <g transform={`scale(${1 - 0.22 * aperto})`}>
      <circle r={54} fill="#000000" opacity={0.22} transform="translate(8 12)" />
      <circle r={54} fill={contorno} fillOpacity={0.3 + 0.35 * aperto} stroke={contorno} strokeWidth={14} />
      <circle r={54} fill="none" stroke={cor} strokeWidth={7} />
    </g>
  );
}

type Props = { rota: Ponto[]; cliques: number[]; t: number; cor: string; contorno: string; some?: number };

export function Cursor({ rota, cliques, t, cor, contorno, some }: Props) {
  const { deitado } = useCena();
  const { x, y } = posicaoNaRota(rota, t);
  const aperto = Math.max(0, ...cliques.map((c) => pulso(t, c - 0.08, 0.22)));
  const sumir = some === undefined ? 0 : parte(t, some, 0.25);
  return (
    <svg style={{ position: 'absolute', left: 0, top: 0, overflow: 'visible' }} width={1} height={1} opacity={1 - sumir}>
      {cliques.map((c) => {
        const q = chega(t, c, 0.45);
        return q > 0 && q < 1 ? <circle key={c} cx={x} cy={y} r={20 + 100 * q} fill="none" stroke={cor} strokeWidth={14 * (1 - q)} /> : null;
      })}
      {deitado ? (
      <g transform={`translate(${x} ${y}) scale(${1 - 0.14 * aperto})`}>
        <path d="M0 0 L0 108 L28 82 L47 126 L69 116 L50 74 L88 72 Z" fill="#000000" opacity={0.3} transform="translate(9 13)" />
        <path d="M0 0 L0 108 L28 82 L47 126 L69 116 L50 74 L88 72 Z" fill={cor} stroke={contorno} strokeWidth={8} strokeLinejoin="round" />
      </g>
      ) : (
        <g transform={`translate(${x} ${y})`}>
          <Toque aperto={aperto} cor={cor} contorno={contorno} />
        </g>
      )}
    </svg>
  );
}
