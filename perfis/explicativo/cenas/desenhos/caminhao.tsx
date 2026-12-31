// Caminhão que chega rodando e balançando; quando para, o aviso aparece.
import { chegar, limitar, misto, pulso } from '../comum/ritmo.ts';
import { Certo, Grupo, traco, type PropsDesenho } from './traco.tsx';

const CHEGA_S = 1.8;
const DE_ONDE_VEM = -90;
const RAIO = 54;

function Roda({ c, x, giro }: { c: PropsDesenho['c']; x: number; giro: number }) {
  return (
    <Grupo x={x} y={-RAIO} giro={giro}>
      <circle r={RAIO} fill={c.escuro} {...traco(c)} />
      <circle r={26} fill={c.neutro} {...traco(c, 5)} />
      <path d="M-17 0 H17 M0 -17 V17" {...traco(c, 5)} />
    </Grupo>
  );
}

function Carroceria({ c }: Pick<PropsDesenho, 'c'>) {
  return (
    <g>
      <rect x={-270} y={-336} width={356} height={240} rx={18} fill={c.cor1} {...traco(c)} />
      <rect x={-270} y={-152} width={356} height={26} fill={c.cor2} {...traco(c)} />
      <circle cx={-92} cy={-240} r={62} fill={c.branco} {...traco(c)} />
      <path d="M-128 -256 L-92 -274 L-56 -256 L-92 -238 Z" fill={c.papelao} {...traco(c, 5)} />
      <path d="M-128 -256 V-220 L-92 -202 V-238 Z M-56 -256 V-220 L-92 -202 V-238 Z" fill={c.papelaoEscuro} {...traco(c, 5)} />
      <path d="M98 -278 H190 C206 -278 214 -272 222 -260 L266 -190 C272 -182 274 -174 274 -164 V-96 H98 Z" fill={c.cor2} {...traco(c)} />
      <path d="M128 -250 H184 C192 -250 196 -248 200 -242 L232 -190 H128 Z" fill={c.cor1Clara} {...traco(c)} />
      <path d="M128 -160 H154" {...traco(c, 8)} />
      <rect x={258} y={-150} width={20} height={28} rx={6} fill={c.branco} {...traco(c, 5)} />
      <rect x={-278} y={-100} width={562} height={24} rx={10} fill={c.neutroEscuro} {...traco(c)} />
    </g>
  );
}

export function Caminhao({ c, t }: PropsDesenho) {
  const anda = chegar(t, 0, CHEGA_S);
  const x = misto(DE_ONDE_VEM, 0, anda);
  const giro = (x / RAIO) * (180 / Math.PI);
  const balanco = t > 0 && t < CHEGA_S ? Math.sin(t * 22) * 5 * (1 - anda) : -pulso(t, CHEGA_S - 0.15, CHEGA_S + 0.25) * 6;
  const aviso = chegar(t, 1.85, 2.3);
  const toque = Math.sin(limitar((t - 2.1) / 0.6) * Math.PI * 4) * 12;
  const poeira = pulso(t, 0.3, 1.5);
  return (
    <g>
      {poeira > 0 ? [0, 1, 2].map((i) => <path key={i} d={`M${x - 296 - i * 8} ${-236 + i * 56} h${-60 * poeira}`} {...traco(c, 8)} />) : null}
      <Grupo x={x}>
        <Grupo y={balanco}>
          <Carroceria c={c} />
        </Grupo>
        {[-188, -58, 184].map((rx) => <Roda key={rx} c={c} x={rx} giro={giro} />)}
      </Grupo>
      {aviso > 0 ? (
        <Grupo y={-432} escala={aviso}>
          <path d="M-52 -46 H52 C68 -46 76 -38 76 -22 V26 C76 42 68 50 52 50 H16 L0 70 L-16 50 H-52 C-68 50 -76 42 -76 26 V-22 C-76 -38 -68 -46 -52 -46 Z" fill={c.branco} {...traco(c)} />
          <Grupo x={-18} giro={toque}>
            <path d="M-26 16 C-18 6 -20 -26 0 -26 C20 -26 18 6 26 16 Z" fill={c.cor2} {...traco(c, 5)} />
            <path d="M-7 24 C-4 32 4 32 7 24" fill="none" {...traco(c, 5)} />
          </Grupo>
          <Certo c={c} x={36} y={2} r={22} />
        </Grupo>
      ) : null}
    </g>
  );
}
