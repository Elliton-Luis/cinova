// Pontos, riscos, fio, marca de rolo e as luzes que vazam no filme antigo.
import { AbsoluteFill } from 'remotion';
import { antecedenciaDaMarca, LUZ_DA_TROCA } from '../roteiro/filme_antigo.ts';
import {
  calcularLuzQuente,
  desenharFio,
  listarManchas,
  listarRiscos,
  QUADROS_DA_MARCA,
  type PedidoDoQuadro,
} from './defeitos_do_filme.ts';

const CLARO = 'rgb(236,226,205)';
const ESCURO = 'rgb(13,10,8)';
// A marca fica no canto, acima de onde o crédito da obra começa.
const MARCA_DA_DIREITA_PX = 118;
const MARCA_DO_ALTO_PX = 58;
const MARCA_RAIO_X_PX = 19;
const MARCA_RAIO_Y_PX = 26;

// Vaza por um lado ou pelo outro, conforme o quadro da troca.
const LuzDaTroca: React.FC<{ pedido: PedidoDoQuadro }> = ({ pedido: { quadro, forca, trocas } }) => {
  const troca = trocas.find((t) => quadro >= t && quadro < t + LUZ_DA_TROCA.length);
  if (troca === undefined) return null;
  const luz = LUZ_DA_TROCA[quadro - troca] * forca;
  const rumo = troca % 2 ? 'to right' : 'to left';
  const cor = (parte: number) => `rgba(215,95,20,${(luz * parte).toFixed(3)})`;
  return (
    <AbsoluteFill
      style={{ mixBlendMode: 'plus-lighter', background: `linear-gradient(${rumo}, ${cor(0)} 62%, ${cor(0.11)} 74.7%, ${cor(0.44)} 87.3%, ${cor(1)} 100%)` }}
    />
  );
};

export const SujeiraDoFilme: React.FC<{ pedido: PedidoDoQuadro }> = ({ pedido }) => {
  const { quadro, fps, largura, altura, trocas } = pedido;
  const manchas = listarManchas(pedido);
  const riscos = listarRiscos(pedido);
  const fio = desenharFio(pedido);
  const marca = trocas.some((t) => quadro - (t - antecedenciaDaMarca(fps)) >= 0 && quadro - (t - antecedenciaDaMarca(fps)) < QUADROS_DA_MARCA);
  const quente = calcularLuzQuente(pedido);
  return (
    <>
      {(manchas.length > 0 || riscos.length > 0 || fio || marca) && (
        <svg width={largura} height={altura} style={{ position: 'absolute', top: 0, left: 0 }}>
          {riscos.map((r, i) => (
            <line key={i} x1={r.x1} y1={0} x2={r.x2} y2={altura} stroke={CLARO} strokeOpacity={r.opacidade} strokeWidth={r.espessura} />
          ))}
          {fio && <polyline points={fio} fill="none" stroke={ESCURO} strokeOpacity={0.72} strokeWidth={3} />}
          {manchas.map((m, i) => (
            <polygon key={i} points={m.pontos} fill={m.clara ? CLARO : ESCURO} fillOpacity={m.clara ? 0.72 : 0.85} />
          ))}
          {marca && <ellipse cx={largura - MARCA_DA_DIREITA_PX} cy={MARCA_DO_ALTO_PX} rx={MARCA_RAIO_X_PX} ry={MARCA_RAIO_Y_PX} fill="rgb(232,205,150)" stroke="rgb(40,30,20)" strokeWidth={3} />}
        </svg>
      )}
      <LuzDaTroca pedido={pedido} />
      {quente > 0 && <AbsoluteFill style={{ backgroundColor: 'rgb(74,52,28)', opacity: quente, mixBlendMode: 'plus-lighter' }} />}
    </>
  );
};
