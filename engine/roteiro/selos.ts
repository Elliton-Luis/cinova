// Selos: a leitura da linha "@ selo", a escolha do logo automático e o tempo de cada selo. Sem disco.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro, CenaTimeline, FalaTimeline, FormatoVideo, LugarDoSelo, SeloCena, SeloTimeline } from '../contratos.ts';
import { dividirPalavras } from './palavras.ts';
import { listarPalavrasDaCena, normalizarPalavra, quadroMandado, type PalavraDaCena, type TempoDaCena } from './tempo_dos_elementos.ts';

export const LUGARES_DO_SELO: readonly LugarDoSelo[] = ['alto_esquerda', 'alto_direita', 'baixo_direita', 'direita', 'centro'];
export const SELOS_POR_CENA = 2;
const LOGOS_AUTOMATICOS_POR_VIDEO = 5;
const DURACAO_DO_LOGO_AUTOMATICO_S = 4;
const FOLGA_ANTES_DO_FIM_S = 0.3;
const ENTRADA_SEM_PALAVRA_S = 0.5;
const MINIMO_NA_TELA = 12; // quadros: a entrada e a saída inteiras

export type Logo = { id: string; nomes: string[]; ambiguo: boolean };
export type SeloPlanejado = SeloCena & { tipo: SeloTimeline['tipo']; imagem: string; automatico?: true };
export type PlanoDeSelos = { porCena: SeloPlanejado[][]; avisos: string[] };

export const caminhoDoLogo = (id: string): string => `assets/logos/${id}.png`;

export function lerSelo(params: Record<string, unknown>): SeloCena {
  const selo: SeloCena = {};
  for (const chave of ['imagem', 'logo', 'quando', 'ate', 'lugar'] as const) {
    const valor = String(params[chave] ?? '').trim();
    if (valor) selo[chave] = valor;
  }
  return selo;
}

type Mencao = { logo: Logo; cena: number; nome: string; quando: string };

// A primeira vez de cada empresa, na ordem da fala. O nome mais longo ganha: "google gemini" não é "google".
function listarMencoes(cenas: CenaRoteiro[], logos: Logo[]): Mencao[] {
  const nomes = logos
    .flatMap((logo) => logo.nomes.map((nome) => ({ logo, nome, termos: dividirPalavras(nome).map(normalizarPalavra).filter(Boolean) })))
    .filter((n) => n.termos.length)
    .sort((a, b) => b.termos.length - a.termos.length);
  const primeiras = new Map<string, Mencao>();
  cenas.forEach((cena, indice) => {
    const ditas = cena.falas.flatMap((f) => dividirPalavras(f.texto)).map(normalizarPalavra);
    for (let i = 0; i < ditas.length; ) {
      const achado = nomes.find((n) => n.termos.every((termo, k) => ditas[i + k] === termo));
      if (achado && !primeiras.has(achado.logo.id)) {
        const vez = ditas.slice(0, i + 1).filter((d) => d === ditas[i]).length;
        primeiras.set(achado.logo.id, { logo: achado.logo, cena: indice, nome: achado.nome, quando: `${ditas[i]}#${vez}` });
      }
      i += achado?.termos.length ?? 1;
    }
  });
  return [...primeiras.values()];
}

const seloDoRoteiro = (s: SeloCena): SeloPlanejado => ({
  ...s,
  tipo: s.logo ? 'carta' : 'print',
  imagem: s.logo ? caminhoDoLogo(s.logo) : (s.imagem ?? ''),
});

/** `logos` vazio: só os selos escritos no roteiro. */
export function planejarSelos(cenas: CenaRoteiro[], logos: Logo[]): PlanoDeSelos {
  const porCena = cenas.map((c) => (c.selos ?? []).map(seloDoRoteiro));
  const escritos = new Set(porCena.flat().map((s) => s.logo));
  const avisos: string[] = [];
  let automaticos = 0;
  for (const { logo, cena, nome, quando } of listarMencoes(cenas, logos)) {
    if (escritos.has(logo.id)) continue;
    const onde = `Cena "${cenas[cena].id}"`;
    const pedido = `@ selo logo=${logo.id} quando="${nome.split(' ')[0]}"`;
    if (logo.ambiguo) {
      avisos.push(`A fala diz "${nome}". Se for a empresa, ponha: ${pedido}.`);
    } else if (porCena[cena].length >= SELOS_POR_CENA) {
      avisos.push(`${onde}: já tem ${SELOS_POR_CENA} selos. O logo "${logo.id}" não entra sozinho.`);
    } else if (automaticos >= LOGOS_AUTOMATICOS_POR_VIDEO) {
      avisos.push(`${onde}: o vídeo já tem ${LOGOS_AUTOMATICOS_POR_VIDEO} logos automáticos. Se quiser mais um, ponha: ${pedido}.`);
    } else {
      porCena[cena].push({ tipo: 'carta', imagem: caminhoDoLogo(logo.id), logo: logo.id, quando, automatico: true });
      automaticos++;
    }
  }
  return { porCena, avisos };
}

// Palavra que a fala não tem: o selo entra no começo da cena.
export function marcarTemposDosSelos(
  selos: SeloPlanejado[],
  palavras: PalavraDaCena[],
  { duracao, fps }: TempoDaCena,
  lugarPadrao: LugarDoSelo,
): SeloTimeline[] {
  const fimPadrao = duracao - Math.round(FOLGA_ANTES_DO_FIM_S * fps);
  return selos.map((s) => {
    const pedida = s.quando ? (quadroMandado(s.quando, palavras) ?? 0) : ENTRADA_SEM_PALAVRA_S * fps;
    const entra = Math.round(Math.max(0, pedida));
    const ate = quadroMandado(s.ate, palavras);
    const semPedido = s.automatico ? Math.min(entra + Math.round(DURACAO_DO_LOGO_AUTOMATICO_S * fps), fimPadrao) : fimPadrao;
    const pedido = ate !== null && ate > entra ? Math.round(ate) : semPedido;
    const sai = Math.min(duracao, pedido - entra < MINIMO_NA_TELA ? Math.max(pedido, entra + MINIMO_NA_TELA) : pedido);
    const lugar = s.lugar ? { lugar: s.lugar as LugarDoSelo } : { lugar: lugarPadrao, lugar_padrao: true as const };
    return { tipo: s.tipo, imagem: s.imagem, entra, sai, ...lugar };
  });
}

export function colocarSelos(cena: CenaTimeline, selos: SeloPlanejado[], falas: FalaTimeline[], formato: FormatoVideo): void {
  if (!selos.length) return;
  const deitado = formato.largura > formato.altura;
  const lugar = METADADOS_CENAS[cena.tipo]?.lugar_do_selo?.(cena.params, deitado) ?? 'alto_direita';
  const tempo = { duracao: cena.duracao, fps: formato.fps };
  cena.selos = marcarTemposDosSelos(selos, listarPalavrasDaCena(falas, cena), tempo, lugar);
}
