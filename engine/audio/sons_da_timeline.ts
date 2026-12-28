// Que sons tocam e em que quadro: os do roteiro ou os automáticos do perfil.
import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type {
  CenaRoteiro,
  CenaTimeline,
  FalaTimeline,
  PerfilVideo,
  RegraFoleyCena,
  SomTimeline,
} from '../contratos.ts';
import { listarPalavrasDaCena, quadroMandado, type PalavraDaCena } from '../roteiro/tempo_dos_elementos.ts';

export type CenaComSom = {
  roteiro: CenaRoteiro;
  timeline: CenaTimeline;
  duracaoDaFala: number; // sem a sobra do fim do áudio, que só a última cena ganha
};

type Candidato = SomTimeline & { automatico: boolean; prioridade: number };
type Contexto = { fps: number; perfil: PerfilVideo; resolverSom: (nome: string) => string };

const VOLUME_DO_SOM_DO_ROTEIRO = 0.5;

function listarSonsDoRoteiro(cena: CenaComSom, palavras: PalavraDaCena[], { fps, resolverSom }: Contexto): Candidato[] {
  return cena.roteiro.sons.map((s) => {
    // Palavra que a fala não tem: o som toca no começo da cena.
    const atraso = s.quando ? (quadroMandado(s.quando, palavras) ?? 0) : Math.round((s.em ?? 0) * fps);
    const dur =
      s.duracao === 'cena'
        ? Math.max(1, cena.duracaoDaFala - atraso)
        : s.duracao
          ? Math.round(s.duracao * fps)
          : undefined;
    return {
      arquivo: resolverSom(s.som),
      inicio: cena.timeline.inicio + atraso,
      ...(dur ? { duracao: dur } : {}),
      volume: s.volume ?? VOLUME_DO_SOM_DO_ROTEIRO,
      automatico: false,
      prioridade: 0,
    };
  });
}

// null quando a regra não vale para a cena.
function calcularAtraso(r: RegraFoleyCena, cena: CenaComSom, palavras: PalavraDaCena[], fps: number): number | null {
  if (r.com) {
    const valor = String(cena.roteiro.params[r.com] ?? '').trim();
    if (!valor || (r.valor !== undefined && valor !== r.valor)) return null;
    const { duracao } = cena.timeline;
    const instantes = METADADOS_CENAS[cena.roteiro.tipo]?.instantes_dos_elementos?.(cena.roteiro.params, palavras, { duracao, fps });
    const quadro = instantes?.[r.com];
    return quadro === undefined || quadro >= duracao ? null : quadro;
  }
  const durSegundos = cena.duracaoDaFala / fps;
  let instanteS = r.em_s ?? 0;
  if (r.em_fracao !== undefined) {
    instanteS = durSegundos * r.em_fracao;
    if (r.max_em_s !== undefined) instanteS = Math.min(r.max_em_s, instanteS);
  }
  return instanteS >= durSegundos ? null : Math.round(instanteS * fps);
}

function listarSonsAutomaticos(cena: CenaComSom, palavras: PalavraDaCena[], { fps, perfil, resolverSom }: Contexto): Candidato[] {
  if (cena.roteiro.params.sons === 'nenhum') return [];
  return (perfil.foley_padrao[cena.roteiro.tipo] ?? []).flatMap((r) => {
    const atraso = calcularAtraso(r, cena, palavras, fps);
    if (atraso === null) return [];
    return [{
      arquivo: resolverSom(r.som),
      inicio: cena.timeline.inicio + atraso,
      ...(r.duracao_s ? { duracao: Math.round(r.duracao_s * fps) } : {}),
      volume: r.volume,
      automatico: true,
      prioridade: r.prioridade ?? 0,
    }];
  });
}

// Maior prioridade primeiro; com prioridade igual, o que toca antes.
function afastarAutomaticos(candidatos: Candidato[], intervalo: number): Candidato[] {
  const aceitos = new Set(candidatos.filter((c) => !c.automatico));
  const automaticos = candidatos
    .filter((c) => c.automatico)
    .sort((a, b) => b.prioridade - a.prioridade || a.inicio - b.inicio);
  for (const som of automaticos) {
    if ([...aceitos].every((outro) => Math.abs(outro.inicio - som.inicio) >= intervalo)) aceitos.add(som);
  }
  return candidatos.filter((c) => aceitos.has(c));
}

export function listarSonsDaTimeline(cenas: CenaComSom[], falas: FalaTimeline[], contexto: Contexto): SomTimeline[] {
  const candidatos = cenas.flatMap((cena) => {
    const palavras = listarPalavrasDaCena(falas, cena.timeline);
    return cena.roteiro.sons.length > 0
      ? listarSonsDoRoteiro(cena, palavras, contexto)
      : listarSonsAutomaticos(cena, palavras, contexto);
  });
  const intervalo = Math.round((contexto.perfil.mixagem?.intervalo_min_s ?? 0) * contexto.fps);
  const escolhidos = intervalo ? afastarAutomaticos(candidatos, intervalo) : candidatos;
  return escolhidos.map(({ automatico, prioridade, ...som }) => som);
}
