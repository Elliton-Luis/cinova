// Prédio de serviço público ou empresa: bandeira ao vento e janelas que acendem.
import { chegar, limitar, suave } from '../comum/ritmo.ts';
import { Certo, Planta, traco, type PropsDesenho } from './traco.tsx';

const COLUNAS = [-168, -88, 88, 168];
const JANELAS = [-128, 128, 0];

function Bandeira({ c, t }: PropsDesenho) {
  // A onda perde a força e para na forma do começo.
  const forca = t > 0 ? Math.sin(limitar(t / 2.6) * Math.PI) : 0;
  const onda = Math.sin(t * 8) * 14 * forca;
  return (
    <g>
      <path d="M0 -430 V-506" {...traco(c, 8)} />
      <path d={`M4 -504 C32 ${-516 + onda} 56 ${-492 - onda} 92 ${-504 + onda} V${-458 + onda} C56 ${-446 - onda} 32 ${-470 + onda} 4 -458 Z`} fill={c.cor2} {...traco(c)} />
    </g>
  );
}

export function Predio({ c, t }: PropsDesenho) {
  return (
    <g>
      <rect x={-216} y={-298} width={432} height={246} fill={c.branco} {...traco(c)} />
      <path d="M-244 -336 L0 -434 L244 -336 Z" fill={c.cor1} {...traco(c)} />
      <circle cx={0} cy={-372} r={24} fill={c.branco} {...traco(c, 5)} />
      <rect x={-236} y={-338} width={472} height={42} rx={6} fill={c.cor1Clara} {...traco(c)} />
      {JANELAS.slice(0, 2).map((x, i) => {
        const luz = suave(t, 0.4 + i * 0.4, 0.75 + i * 0.4);
        return (
          <g key={x}>
            <rect x={x - 22} y={-252} width={44} height={120} rx={22} fill={c.cor1Clara} {...traco(c, 5)} />
            <rect x={x - 22} y={-252} width={44} height={120} rx={22} fill={c.cor2} opacity={c.cor2 === c.fundo ? 0 : luz} />
            <path d={`M${x} -252 V-132 M${x - 22} -192 H${x + 22}`} {...traco(c, 4)} />
          </g>
        );
      })}
      <path d="M-46 -52 V-196 C-46 -256 46 -256 46 -196 V-52 Z" fill={c.cor1Escura} {...traco(c)} />
      <path d="M0 -240 V-52" {...traco(c, 4)} />
      {COLUNAS.map((x) => (
        <g key={x}>
          <rect x={x - 19} y={-296} width={38} height={244} fill={c.neutro} {...traco(c)} />
          <rect x={x - 27} y={-296} width={54} height={18} rx={4} fill={c.branco} {...traco(c, 5)} />
          <rect x={x - 27} y={-70} width={54} height={18} rx={4} fill={c.branco} {...traco(c, 5)} />
        </g>
      ))}
      <rect x={-240} y={-54} width={480} height={28} rx={5} fill={c.neutroEscuro} {...traco(c)} />
      <rect x={-270} y={-28} width={540} height={28} rx={5} fill={c.neutro} {...traco(c)} />
      <Bandeira c={c} t={t} />
      <Planta c={c} x={-286} escala={0.8} />
      <Planta c={c} x={286} escala={0.8} />
      <Certo c={c} x={212} y={-424} r={34} escala={chegar(t, 1.4, 1.8)} />
    </g>
  );
}
