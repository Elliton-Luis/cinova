// T50: os oito efeitos da segunda leva e o que cada um pede, como o contrato diz. Sem navegador.
import { FUNDO } from './efeitos_vivo_de_teste.ts';

export const LEVA2: Record<string, string[]> = {
  ouro: [],
  tinta: [FUNDO],
  agua: [FUNDO],
  derreter: [FUNDO],
  tear: [FUNDO],
  constelacao: [],
  restauro: [],
  gravura: [],
};
export const comEfeitoDaLeva2 = (nome: string, extra = ''): string => `imagem="obra.png" efeito=${nome} ${LEVA2[nome].join(' ')} ${extra}`;
