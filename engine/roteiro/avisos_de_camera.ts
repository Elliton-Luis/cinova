// Câmera que aproxima e afasta na mesma cena parece flutuar. Os zooms vêm do catálogo da cena.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro } from '../contratos.ts';

const FOLGA_DO_ZOOM = 1.05;

function vaiEVolta(zooms: number[]): boolean {
  let [menor, maior, subiu, desceu] = [zooms[0], zooms[0], false, false];
  for (const zoom of zooms.slice(1)) {
    if (subiu && zoom * FOLGA_DO_ZOOM < maior) return true;
    if (desceu && zoom > menor * FOLGA_DO_ZOOM) return true;
    subiu ||= zoom > menor * FOLGA_DO_ZOOM;
    desceu ||= zoom * FOLGA_DO_ZOOM < maior;
    [menor, maior] = [Math.min(menor, zoom), Math.max(maior, zoom)];
  }
  return false;
}

export function listarAvisosDeCamera(cenas: CenaRoteiro[]): string[] {
  return cenas
    .filter((cena) => vaiEVolta(METADADOS_CENAS[cena.tipo]?.zooms_da_camera?.(cena.params) ?? []))
    .map((cena) => `Cena "${cena.id}": a camera aproxima e afasta na mesma cena. Use 2 pontos, do todo ao detalhe que a fala cita.`);
}
