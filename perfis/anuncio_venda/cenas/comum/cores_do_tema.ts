// As cores da cena: as do `perfil.json` do projeto ou as de fábrica.
import { useMemo } from 'react';
import { useTemaPerfil } from '../../../_base/params.ts';
import { criarPaleta, type Paleta } from './paleta.ts';

export function usePaleta(): Paleta {
  const { destaque, destaque_secundario } = useTemaPerfil();
  return useMemo(() => criarPaleta(destaque, destaque_secundario), [destaque, destaque_secundario]);
}
