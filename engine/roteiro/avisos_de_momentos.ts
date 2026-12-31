// O efeito é o ponto alto: momentos fortes demais, ou seguidos, deixam de marcar.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro, PerfilVideo } from '../contratos.ts';
import { estimarSegundos } from './pausa.ts';

type Momento = { cena: CenaRoteiro; posicao: number; fim: number }; // `fim`: a última cena dele

function listarMomentos(cenas: CenaRoteiro[]): Momento[] {
  const momentos: Momento[] = [];
  cenas.forEach((cena, i) => {
    const ficha = METADADOS_CENAS[cena.tipo];
    if (!ficha?.gesto_forte?.(cena.params)) return;
    const anterior = momentos.at(-1);
    if (anterior?.fim === i - 1 && ficha.continua_o_momento?.(cenas[i - 1], cena.params)) anterior.fim = i;
    else momentos.push({ cena, posicao: i, fim: i });
  });
  return momentos;
}

export function listarAvisosDeMomentos(cenas: CenaRoteiro[], regras: PerfilVideo['avisos_da_tela']): string[] {
  if (!regras?.momentos) return [];
  const { maximo, ate_s: ate, mais_um_a_cada_s: cada } = regras.momentos;
  const momentos = listarMomentos(cenas);
  const total = cenas.reduce((soma, c) => soma + estimarSegundos(c) + (c.pausa ?? 0), 0);
  const teto = maximo + Math.floor(Math.max(0, total - ate) / cada);
  const demais = momentos.length > teto
    ? [`Há ${momentos.length} momentos fortes em cerca de ${Math.round(total)} s. Use no máximo ${teto}: ${maximo} até ${ate} s, e mais 1 a cada ${cada} s depois. Deixe o efeito só nos momentos mais importantes.`]
    : [];
  const seguidos = momentos.slice(1).flatMap((momento, i) =>
    momento.posicao === momentos[i].fim + 1
      ? [`Cenas "${cenas[momentos[i].fim].id}" e "${momento.cena.id}": 2 momentos fortes seguidos. Ponha uma cena simples entre eles.`]
      : []);
  return [...demais, ...seguidos];
}
