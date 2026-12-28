// Texto que demora: a obra espera no centro, com movimento lento, e desliza para o lado quando ele chega.
import { Easing, interpolate, useCurrentFrame, useVideoConfig } from 'remotion';
import { medirVazio, obraVaiAoCentro, type LeituraDaCena } from '../../../engine/roteiro/comeco_vazio.ts';
import type { TempoDaCena } from '../../../engine/roteiro/tempo_dos_elementos.ts';
import { CLAMP, type PropsCena } from '../../_base/params.ts';

const DURACAO_DO_DESLIZE_S = 0.7;
// A obra chega ao lugar antes de a primeira letra subir.
const FOLGA_ANTES_DO_TEXTO = 2;

// `falta`: de 1 (obra no centro) a 0 (obra no lugar dela).
export function useObraNoCentro(leitura: LeituraDaCena, tempo: TempoDaCena, movimento: PropsCena['movimento']) {
  const quadro = useCurrentFrame();
  const { fps } = useVideoConfig();
  if (!obraVaiAoCentro(leitura, tempo)) return { falta: 0, movimento };
  const fim = medirVazio(leitura) - FOLGA_ANTES_DO_TEXTO;
  const falta = interpolate(quadro, [fim - Math.round(DURACAO_DO_DESLIZE_S * fps), fim], [1, 0], { ...CLAMP, easing: Easing.inOut(Easing.cubic) });
  return { falta, movimento: movimento && movimento !== 'nenhum' ? movimento : ('aproximar' as const) };
}
