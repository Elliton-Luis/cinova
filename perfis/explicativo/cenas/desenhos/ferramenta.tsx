// Caixa de ferramentas: a engrenagem gira e as ferramentas sobem.
import { chegar, misto, suave } from '../comum/ritmo.ts';
import { Certo, Grupo, traco, type PropsDesenho } from './traco.tsx';

// Oito dentes: um quarto de volta termina igual ao começo.
function Engrenagem({ c, x, y, raio, giro }: { c: PropsDesenho['c']; x: number; y: number; raio: number; giro: number }) {
  return (
    <Grupo x={x} y={y} giro={giro}>
      {Array.from({ length: 8 }, (_, i) => (
        <rect key={i} x={-raio * 0.19} y={-raio * 1.28} width={raio * 0.38} height={raio * 0.45} rx={8} fill={c.cor2} {...traco(c)} transform={`rotate(${i * 45})`} />
      ))}
      <circle r={raio} fill={c.cor2} {...traco(c)} />
      <circle r={raio * 0.44} fill={c.branco} {...traco(c)} />
    </Grupo>
  );
}

const Chave = ({ c }: Pick<PropsDesenho, 'c'>) => (
  <g>
    <rect x={-22} y={-170} width={44} height={190} rx={14} fill={c.neutroEscuro} {...traco(c)} />
    <path d="M-20 -164 C-62 -176 -68 -232 -28 -254 V-212 L0 -196 L28 -212 V-254 C68 -232 62 -176 20 -164 Z" fill={c.neutroEscuro} {...traco(c)} />
  </g>
);

const Fenda = ({ c }: Pick<PropsDesenho, 'c'>) => (
  <g>
    <rect x={-10} y={-190} width={20} height={100} fill={c.neutro} {...traco(c)} />
    <path d="M-10 -190 L-16 -224 H16 L10 -190 Z" fill={c.neutro} {...traco(c)} />
    <rect x={-32} y={-100} width={64} height={130} rx={24} fill={c.cor2} {...traco(c)} />
    <path d="M-10 -76 V-24 M10 -76 V-24" {...traco(c, 5)} />
  </g>
);

export function Ferramenta({ c, t }: PropsDesenho) {
  const sobe = suave(t, 0.35, 1.0);
  const gira = suave(t, 0.1, 2.4);
  return (
    <g>
      <Engrenagem c={c} x={0} y={-370} raio={80} giro={gira * 90} />
      <Grupo x={-148} y={misto(-190, -226, sobe)} giro={-20}>
        <Chave c={c} />
      </Grupo>
      <Grupo x={148} y={misto(-190, -226, sobe)} giro={20}>
        <Fenda c={c} />
      </Grupo>
      <path d="M-66 -190 V-236 C-66 -258 -56 -268 -34 -268 H34 C56 -268 66 -258 66 -236 V-190" fill="none" stroke={c.linha} strokeWidth={34} strokeLinecap="round" />
      <path d="M-66 -190 V-236 C-66 -258 -56 -268 -34 -268 H34 C56 -268 66 -258 66 -236 V-190" fill="none" stroke={c.cor1} strokeWidth={22} strokeLinecap="round" />
      <rect x={-246} y={-200} width={492} height={200} rx={22} fill={c.cor1} {...traco(c)} />
      <rect x={-246} y={-200} width={492} height={62} rx={22} fill={c.cor1Escura} {...traco(c)} />
      {[-138, 138].map((x) => (
        <rect key={x} x={x - 24} y={-158} width={48} height={52} rx={10} fill={c.branco} {...traco(c, 5)} />
      ))}
      <rect x={-78} y={-84} width={156} height={42} rx={12} fill={c.branco} {...traco(c, 5)} />
      <Certo c={c} x={246} y={-268} r={36} escala={chegar(t, 1.5, 1.9)} />
    </g>
  );
}
