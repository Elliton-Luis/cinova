// T49 e T50: começo, meio e fim de um efeito, comparados com a obra limpa e o fundo limpo na mesma câmera.
import { linha, PARADA, tela, type Tela } from './ensaio_vivo_de_teste.ts';
import type { TimelineProjeto } from '../engine/contratos.ts';
import { EFEITOS_DO_QUADRO } from '../perfis/ensaio_vivo/efeitos/registro.ts';
import { falaCom } from './quadro_de_teste.ts';

/** O quadro da palavra em que o efeito começa. */
export const DE = 30;

/** Fração dos pontos com algum canal bem diferente. */
export function distancia(a: Tela, b: Tela): number {
  let n = 0;
  for (let i = 0; i < a.rgb.length; i += 3) {
    if (Math.max(...[0, 1, 2].map((c) => Math.abs(a.rgb[i + c] - b.rgb[i + c]))) > 40) n++;
  }
  return n / (a.rgb.length / 3);
}

const referencias = new Map<string, Promise<Tela>>();
/** A imagem sem efeito, na mesma câmera; serve aos três momentos, pois nada nela se move. */
export function limpa(imagem: string, formato: string, camera = PARADA): Promise<Tela> {
  const chave = `${imagem} ${formato} ${camera}`;
  if (!referencias.has(chave)) {
    referencias.set(chave, tela(linha(`== c1 vivo_quadro | 8s | imagem="${imagem}" ${camera}`, formato), 120));
  }
  return referencias.get(chave)!;
}

/** Começo (antes da palavra), meio e fim de uma cena de 8 s. */
export async function momentos(nome: string, params: string, formato: string) {
  const tl: TimelineProjeto = linha(`== c1 vivo_quadro | 8s | ${params} ${PARADA} quando_efeito="agora"`, formato, falaCom(['agora', DE]));
  const ideais = EFEITOS_DO_QUADRO.find((e) => e.nome === nome)!.segundos_ideais;
  const meio = Math.round(DE + (Math.min(ideais * tl.formato.fps, tl.duracao - DE - 15)) / 2);
  return { tl, meio, comeco: await tela(tl, 3), doMeio: await tela(tl, meio), fim: await tela(tl, tl.duracao - 1) };
}
