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
import { selosNaImagem } from '../roteiro/comeco_vazio.ts';
import { listarPalavrasDaCena, quadroMandado, type PalavraDaCena, type TempoDaCena } from '../roteiro/tempo_dos_elementos.ts';

export type CenaComSom = {
  roteiro: CenaRoteiro;
  timeline: CenaTimeline;
  duracaoDaFala: number; // sem a sobra do fim do áudio, que só a última cena ganha
  tempo: TempoDaCena;
  atraso: number; // quadros em que a cena anterior ainda cobre esta
};

type Candidato = SomTimeline & { automatico: boolean; prioridade: number };
type Contexto = { fps: number; perfil: PerfilVideo; resolverSom: (nome: string) => string };

const VOLUME_DO_SOM_DO_ROTEIRO = 0.5;
const SOM_DO_SELO = { carta: 'carimbo_borracha', print: 'papel_pousando' };

export const somDoSelo = (tipo: keyof typeof SOM_DO_SELO): string => SOM_DO_SELO[tipo];

// Volume e prioridade são os que o perfil já dá a esse som nas cenas.
function listarSonsDosSelos(cena: CenaComSom, { perfil, resolverSom }: Contexto): Candidato[] {
  if (cena.roteiro.params.sons === 'nenhum') return [];
  const regras = Object.values(perfil.foley_padrao).flat();
  return selosNaImagem(cena.timeline, cena.atraso).map((selo) => {
    const som = somDoSelo(selo.tipo);
    const regra = regras.find((r) => r.som === som);
    return {
      arquivo: resolverSom(som),
      inicio: cena.timeline.inicio + selo.entra,
      volume: regra?.volume ?? VOLUME_DO_SOM_DO_ROTEIRO,
      automatico: true,
      prioridade: regra?.prioridade ?? 0,
    };
  });
}

function listarSonsDoRoteiro(cena: CenaComSom, palavras: PalavraDaCena[], { fps, resolverSom }: Contexto): Candidato[] {
  return cena.roteiro.sons.map((s) => {
    // Palavra que a fala não tem: o som toca no começo da cena.
    const pedido = s.quando ? (quadroMandado(s.quando, palavras) ?? 0) : Math.round((s.em ?? 0) * fps);
    // Nada toca antes de a imagem da cena aparecer.
    const atraso = Math.max(pedido, cena.atraso);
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

// Regra com `acao`: um som por quadro que a ficha da cena informa.
function listarAtrasos(r: RegraFoleyCena, cena: CenaComSom, palavras: PalavraDaCena[], fps: number): number[] {
  if (!r.acao) {
    const atraso = calcularAtraso(r, cena, palavras, fps);
    return atraso === null ? [] : [atraso];
  }
  const { duracao } = cena.timeline;
  const acoes = METADADOS_CENAS[cena.roteiro.tipo]?.instantes_das_acoes?.(cena.roteiro.params, duracao, fps);
  return (acoes?.[r.acao] ?? []).filter((quadro) => quadro < duracao).map((quadro) => Math.max(quadro, cena.atraso));
}

// null quando a regra não vale para a cena.
function calcularAtraso(r: RegraFoleyCena, cena: CenaComSom, palavras: PalavraDaCena[], fps: number): number | null {
  if (r.com) {
    const valor = String(cena.roteiro.params[r.com] ?? '').trim();
    if (!valor || (r.valor !== undefined && valor !== r.valor)) return null;
    const { duracao } = cena.timeline;
    const instantes = METADADOS_CENAS[cena.roteiro.tipo]?.instantes_dos_elementos?.(cena.roteiro.params, palavras, cena.tempo);
    const quadro = instantes?.[r.com];
    return quadro === undefined || quadro >= duracao ? null : Math.max(quadro, cena.atraso);
  }
  const durSegundos = cena.duracaoDaFala / fps;
  let instanteS = r.em_s ?? 0;
  if (r.em_fracao !== undefined) {
    instanteS = durSegundos * r.em_fracao;
    if (r.max_em_s !== undefined) instanteS = Math.min(r.max_em_s, instanteS);
  }
  return instanteS >= durSegundos ? null : Math.max(Math.round(instanteS * fps), cena.atraso);
}

function listarSonsAutomaticos(cena: CenaComSom, palavras: PalavraDaCena[], { fps, perfil, resolverSom }: Contexto): Candidato[] {
  if (cena.roteiro.params.sons === 'nenhum') return [];
  const daCena = METADADOS_CENAS[cena.roteiro.tipo]?.sons_da_cena?.(cena.roteiro.params) ?? [];
  return [...(perfil.foley_padrao[cena.roteiro.tipo] ?? []), ...daCena].flatMap((r) =>
    listarAtrasos(r, cena, palavras, fps).map((atraso) => ({
      arquivo: resolverSom(r.som),
      inicio: cena.timeline.inicio + atraso,
      ...(r.duracao_s ? { duracao: Math.round(r.duracao_s * fps) } : {}),
      volume: r.volume,
      automatico: true,
      prioridade: r.prioridade ?? 0,
    })),
  );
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
    // O "~" troca só os sons automáticos da cena: o do selo toca de todo jeito.
    const daCena = cena.roteiro.sons.length > 0
      ? listarSonsDoRoteiro(cena, palavras, contexto)
      : listarSonsAutomaticos(cena, palavras, contexto);
    return [...daCena, ...listarSonsDosSelos(cena, contexto)];
  });
  const intervalo = Math.round((contexto.perfil.mixagem?.intervalo_min_s ?? 0) * contexto.fps);
  const escolhidos = intervalo ? afastarAutomaticos(candidatos, intervalo) : candidatos;
  return escolhidos.map(({ automatico, prioridade, ...som }) => som);
}
