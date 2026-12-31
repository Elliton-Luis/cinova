// A chamada como botão de chapa, apertado por um dedo.
import { usePaleta } from '../comum/cores_do_tema.ts';
import { interpolate } from 'remotion';
import { CLAMP } from '../../../_base/params.ts';
import { sobre, type Fundo } from '../comum/paleta.ts';
import { mola, useQuadro, type Caixa } from '../comum/quadro.ts';
import { CARTAZ, estiloDaLetra, medirTexto } from '../comum/titular.tsx';
import { Mao } from './mao.tsx';

// A ponta do dedo para nesta fração da largura do botão; a mão ocupa o que está à direita.
export const PONTA_DO_DEDO = 0.86;

export function Botao({ texto, caixa, cores, em, toque }: { texto: string; caixa: Caixa; cores: Fundo; em: number; toque: number }) {
  const { quadro, fps } = useQuadro();
  const { COR } = usePaleta();
  const aperto = interpolate(quadro, [toque - 2, toque + 1, toque + 8], [0, 1, 0], CLAMP);
  const corpo = Math.min(caixa.h * 0.56, ((caixa.w * 0.86) / medirTexto(texto, CARTAZ)) * 100);
  const chapa = cores.fundo === COR.amarelo || cores.fundo === COR.creme ? COR.tinta : COR.amarelo;
  // Depois do toque o botão pulsa: a cena final não fica parada.
  const pulso = quadro > toque + 10 ? Math.max(0, Math.sin(((quadro - toque) / fps) * 4.4)) * 0.022 : 0;
  const onda = interpolate(quadro, [toque, toque + 16], [0, 1], CLAMP);
  const chega = mola(quadro, fps, toque - 14, 1);
  const sai = mola(quadro, fps, toque + 10, 1);
  return (
    <div style={{ position: 'absolute', left: caixa.x, top: caixa.y, width: caixa.w, height: caixa.h, transform: `scale(${mola(quadro, fps, em) + pulso})` }}>
      {onda > 0 && onda < 1 ? (
        <div style={{ position: 'absolute', inset: -onda * 40, border: `${12 * (1 - onda)}px solid ${chapa}` }} />
      ) : null}
      <div style={{ position: 'absolute', inset: 0, background: COR.tinta, transform: 'translate(0px, 18px)' }} />
      <div style={{ position: 'absolute', inset: 0, background: chapa, border: `8px solid ${COR.tinta}`, transform: `translateY(${aperto * 15}px)`, display: 'flex', alignItems: 'center', justifyContent: 'center', color: sobre(chapa), ...estiloDaLetra(CARTAZ), fontSize: corpo }}>
        {texto}
      </div>
      {quadro >= toque - 14 ? (
        <Mao x={caixa.w * PONTA_DO_DEDO + (1 - chega) * 260} y={caixa.h * 0.8 + (1 - chega) * 200 + sai * 36 - aperto * 16} escala={0.7} />
      ) : null}
    </div>
  );
}
