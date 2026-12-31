// O texto é medido no navegador: a cena só desenha com a fonte pronta.
import { useEffect, useState } from 'react';
import { continueRender, delayRender } from 'remotion';
import { carregarFontesPerfis } from './fontes.ts';
import { usePararSemMidia } from './midia.ts';

export function useFontePronta(nomeDaEspera: string): boolean {
  const [pronta, setPronta] = useState(false);
  const [espera] = useState(() => delayRender(nomeDaEspera));
  const parar = usePararSemMidia();
  useEffect(() => {
    carregarFontesPerfis().then(() => setPronta(true)).catch((erro: Error) => parar('a fonte', erro.message));
  }, [parar]);
  useEffect(() => {
    if (pronta) continueRender(espera);
  }, [pronta, espera]);
  return pronta;
}
