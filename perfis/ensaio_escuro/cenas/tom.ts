import { txt } from '../../_base/params.ts';

const TOM_SEPIA = 'sepia(.3) saturate(.9) contrast(1.04)';
const BRILHO_DA_OBRA_BRANCA = 0.85;

const lerLuz = (params: Record<string, unknown>): number => {
  const luz = Number(txt(params, 'luz', '1'));
  return Number.isFinite(luz) && luz > 0 ? Math.min(2, Math.max(0.5, luz)) : 1;
};

// A obra usa as cores dela. `tom="sepia"` liga o sépia, `inverter=true` troca claro por escuro e `luz` ajusta o brilho.
export function filtroDoTom(params: Record<string, unknown>, reducao = 1): string {
  const luz = lerLuz(params) * reducao;
  const filtros = [
    txt(params, 'inverter') === 'true' ? 'invert(1)' : '',
    txt(params, 'tom') === 'sepia' ? TOM_SEPIA : '',
    luz === 1 ? '' : `brightness(${luz})`,
  ];
  return filtros.filter(Boolean).join(' ') || 'none';
}

// Em tela cheia, uma gravura ou um diagrama quase branco perde brilho para não estourar.
export function filtroDaTelaCheia(params: Record<string, unknown>, quaseBranca: boolean): string {
  const estoura = quaseBranca && txt(params, 'inverter') !== 'true';
  return filtroDoTom(params, estoura ? BRILHO_DA_OBRA_BRANCA : 1);
}
