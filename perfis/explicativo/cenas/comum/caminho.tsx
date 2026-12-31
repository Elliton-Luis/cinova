// O caminho entre as estações, o pacote que anda por ele e as duas pontas.
import { traco } from '../desenhos/traco.tsx';
import type { Cores } from './cores.ts';
import type { Mundo } from './mundo.ts';
import { Objeto } from './objeto.tsx';
import type { TemaDoDesenho } from './parametros.ts';
import { limitar } from './ritmo.ts';

type Props = { c: Cores; mundo: Mundo; mapa: number; aceso: number; riscado?: number };

// `aceso`: até onde o caminho já foi percorrido (-1 a total). `riscado`: até onde já foi desenhado.
export function Caminho({ c, mundo, mapa, aceso, riscado = mundo.total }: Props) {
  const trechos = Array.from({ length: mundo.total + 1 }, (_, i) => i - 1);
  const largada = mundo.noCaminho(-1, mapa);
  const chegada = mundo.noCaminho(mundo.total, mapa);
  const feito = limitar(aceso - (mundo.total - 1));
  return (
    <g fill="none" strokeLinecap="round">
      {trechos.map((k) => {
        const [a, b, d, e] = mundo.trecho(k, mapa);
        const rota = `M${a.x} ${a.y} C${b.x} ${b.y} ${d.x} ${d.y} ${e.x} ${e.y}`;
        const desenhado = limitar(riscado - k);
        const percorrido = limitar(aceso - k);
        return (
          <g key={k}>
            {desenhado > 0 ? <path d={rota} stroke={c.neutro} strokeWidth={34} pathLength={1} strokeDasharray={`${desenhado} 2`} /> : null}
            {desenhado >= 1 ? <path d={rota} stroke={c.neutroEscuro} strokeWidth={8} strokeDasharray="2 30" /> : null}
            {percorrido > 0 ? <path d={rota} stroke={c.cor1} strokeWidth={34} pathLength={1} strokeDasharray={`${percorrido} 2`} /> : null}
            {percorrido >= 1 ? <path d={rota} stroke={c.branco} strokeWidth={6} strokeDasharray="2 30" /> : null}
          </g>
        );
      })}
      <circle cx={largada.x} cy={largada.y} r={32} fill={aceso > -1 ? c.cor1 : c.fundo} {...traco(c, 8)} />
      <g transform={`translate(${chegada.x} ${chegada.y}) scale(${1 + 0.25 * Math.sin(Math.PI * feito)})`}>
        <circle r={32} fill={feito >= 1 ? c.cor1 : c.fundo} {...traco(c, 8)} />
        <path d="M0 -32 V-150" {...traco(c, 8)} />
        <path d="M4 -150 H104 L80 -120 L104 -90 H4 Z" fill={feito >= 1 ? c.cor2 : c.fundo} {...traco(c, 8)} />
      </g>
    </g>
  );
}

// O mesmo pacote percorre o serviço inteiro e some atrás de cada estação.
export function Pacote({ c, mundo, mapa, s, tema }: { c: Cores; mundo: Mundo; mapa: number; s: number; tema: TemaDoDesenho }) {
  const { x, y } = mundo.noCaminho(s, mapa);
  const salto = Math.abs(Math.sin(s * Math.PI * 4)) * 26;
  // Dentro de uma estação o pacote some: nenhuma fresta do desenho o mostra.
  const dentro = s > -0.5 && s < mundo.total - 0.5;
  const visivel = dentro ? limitar(Math.abs(s - Math.round(s)) * 5) : 1;
  if (visivel <= 0) return null;
  return (
    <g transform={`translate(${x} ${y - 8 - salto}) scale(${visivel})`}>
      {tema === 'entrega' ? (
        <g>
          <rect x={-46} y={-76} width={92} height={76} rx={10} fill={c.cor2} {...traco(c, 7)} />
          <rect x={-13} y={-76} width={26} height={40} fill={c.cor1} {...traco(c, 5)} />
          <path d="M-28 -18 H6" {...traco(c, 5)} />
        </g>
      ) : (
        <Objeto c={c} tema={tema} />
      )}
    </g>
  );
}
