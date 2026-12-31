// Avisos sobre o efeito de cada cena: curto demais, tarde demais e repetido. Os dados vêm do catálogo da cena.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro, RoteiroParsed } from '../contratos.ts';
import { dividirPalavras } from './palavras.ts';
import { estimarSegundos, PALAVRAS_POR_SEGUNDO } from './pausa.ts';
import { quadroMandado } from './tempo_dos_elementos.ts';

const SUGESTOES = 3;

export const lerEfeitoDaCena = (cena: CenaRoteiro): string | null => METADADOS_CENAS[cena.tipo]?.efeito_usado?.(cena.params) ?? null;

function avisarCurtas(cenas: CenaRoteiro[]): string[] {
  return cenas.flatMap((cena) => {
    const minimo = METADADOS_CENAS[cena.tipo]?.segundos_minimos?.(cena.params) ?? 0;
    const dura = estimarSegundos(cena) + (cena.pausa ?? 0);
    if (!minimo || dura >= minimo) return [];
    return [`Cena "${cena.id}": cerca de ${dura.toFixed(1)} s é pouco para o efeito "${lerEfeitoDaCena(cena)}". Use ao menos ${minimo} s.`];
  });
}

// Sem o áudio, o instante de cada palavra sai do ritmo médio da fala.
function avisarTardios(cenas: CenaRoteiro[]): string[] {
  return cenas.flatMap((cena) => {
    const quando = typeof cena.params.quando_efeito === 'string' ? cena.params.quando_efeito : undefined;
    const precisa = METADADOS_CENAS[cena.tipo]?.segundos_apos_a_palavra?.(cena.params) ?? 0;
    const ditas = cena.falas.flatMap((f) => dividirPalavras(f.texto));
    const palavras = ditas.map((texto, i) => ({ texto, inicio: i / PALAVRAS_POR_SEGUNDO, fim: (i + 1) / PALAVRAS_POR_SEGUNDO }));
    const instante = precisa ? quadroMandado(quando, palavras) : null;
    const falta = instante === null ? 0 : precisa - (estimarSegundos(cena) + (cena.pausa ?? 0) - instante);
    if (falta <= 0) return [];
    return [`Cena "${cena.id}": depois de quando_efeito="${quando}" faltam cerca de ${falta.toFixed(1)} s para o efeito "${lerEfeitoDaCena(cena)}", que começa antes da palavra. Use uma palavra anterior, ou acrescente pausa à cena.`];
  });
}

function avisarRepetidos(cenas: CenaRoteiro[]): string[] {
  const usados = new Set(cenas.map(lerEfeitoDaCena));
  return [...usados].flatMap((efeito) => {
    const comEle = efeito ? cenas.filter((c) => lerEfeitoDaCena(c) === efeito) : [];
    if (comEle.length < 2) return [];
    const [, segunda] = comEle;
    const livres = (METADADOS_CENAS[segunda.tipo]?.efeitos_ao_alcance?.(segunda.params) ?? []).filter((e) => !usados.has(e));
    const troca = livres.length ? ` Na cena "${segunda.id}", use ${livres.slice(0, SUGESTOES).join(', ')}.` : '';
    return [`O efeito "${efeito}" aparece ${comEle.length} vezes (cenas ${comEle.map((c) => `"${c.id}"`).join(', ')}).${troca}`];
  });
}

export const listarAvisosDeEfeito = ({ cenas }: RoteiroParsed): string[] => [...avisarCurtas(cenas), ...avisarTardios(cenas), ...avisarRepetidos(cenas)];
