import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type {
  CenaRoteiro,
  CenaTimeline,
  FalaTimeline,
  PalavraAlinhada,
  PausaTimeline,
  PerfilVideo,
  RoteiroParsed,
  TimelineProjeto,
} from '../contratos.ts';
import { planejarSelosDoRoteiro } from '../midia/logos.ts';
import { lerComeco, tempoDaCena } from '../roteiro/comeco_vazio.ts';
import { escolherTransicao, lerForcaDoFilme } from '../roteiro/filme_antigo.ts';
import { colocarSelos } from '../roteiro/selos.ts';
import { acrescentarSomDoFilme, SONS_DO_FILME, usaSomDoFilme } from '../roteiro/som_do_filme.ts';
import type { ResultadoAudioVoz } from './adaptadores_voz.ts';
import { escolherCorteDaVoz, limitarLegendaAntesDaPausa } from './pausas_na_timeline.ts';
import { listarSonsDaTimeline, somDoSelo, type CenaComSom } from './sons_da_timeline.ts';

export const RITMO_PADRAO = {
  pausaInicialS: 0.25,
  intervaloS: 0.22,
  pausaFinalS: 0.35,
  cenaSemFalaPadraoS: 3.5,
};

export function listarNomesSonsRoteiro(roteiro: RoteiroParsed, perfil: PerfilVideo): string[] {
  const nomes = new Set<string>();
  const selos = planejarSelosDoRoteiro(roteiro, perfil).porCena;
  for (const [i, c] of roteiro.cenas.entries()) {
    for (const selo of selos[i]) nomes.add(somDoSelo(selo.tipo));
    if (c.sons.length > 0) {
      for (const s of c.sons) nomes.add(s.som);
    } else {
      for (const r of perfil.foley_padrao[c.tipo] ?? []) nomes.add(r.som);
    }
  }
  if (usaSomDoFilme(roteiro, perfil)) for (const som of SONS_DO_FILME) nomes.add(som);
  return [...nomes].sort();
}

// Numera as aparições de um mesmo desenho no vídeo. A primeira fica sem o campo.
function marcarRepeticoes(cenas: CenaTimeline[]): CenaTimeline[] {
  const quantas = new Map<string, number>();
  for (const cena of cenas) {
    const chave = METADADOS_CENAS[cena.tipo]?.parametro_que_se_repete;
    const valor = chave ? String(cena.params[chave] ?? '').trim().toLowerCase() : '';
    if (!valor) continue;
    const vez = quantas.get(`${chave}=${valor}`) ?? 0;
    if (vez) cena.vez = vez;
    quantas.set(`${chave}=${valor}`, vez + 1);
  }
  return cenas;
}

export function montarTimelineProjeto(
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  audio: ResultadoAudioVoz,
  resolverSom: (nome: string) => string,
  potencias: number[] | null = null, // de `lerVozDasPausas`
): TimelineProjeto {
  const fps = roteiro.formato.fps;
  const forca = lerForcaDoFilme(roteiro, perfil);
  const filme = forca ? { filme_antigo: forca } : {};
  const paraFrames = (s: number) => Math.round(s * fps);

  const cenasTl: CenaTimeline[] = [];
  const falasTl: FalaTimeline[] = [];
  const pausas: PausaTimeline[] = [];
  const duracoesDaFala: number[] = [];
  const transicaoDe = (c: CenaRoteiro) =>
    escolherTransicao({ ...c, transicao: c.transicao ?? METADADOS_CENAS[c.tipo]?.transicao_padrao }, perfil, forca);
  // Os selos vêm antes dos sons: cada selo tem o seu.
  const montarSons = () => {
    const selos = planejarSelosDoRoteiro(roteiro, perfil).porCena;
    cenasTl.forEach((cena, i) => colocarSelos(cena, selos[i], falasTl, roteiro.formato));
    const parcial = { formato: roteiro.formato, cenas: cenasTl, falas: falasTl } as TimelineProjeto;
    return listarSonsDaTimeline(
      cenasTl.map((timeline, i): CenaComSom => ({
        roteiro: roteiro.cenas[i],
        timeline,
        duracaoDaFala: duracoesDaFala[i],
        tempo: tempoDaCena(parcial, i),
        atraso: lerComeco(parcial, i).atraso,
      })),
      falasTl,
      { fps, perfil, resolverSom },
    );
  };

  if (audio.modo === 'externo') {
    const mapa = new Map(audio.cenas.map((c) => [c.id, c]));
    let cursorFrame = 0; // no tempo do áudio original
    let atraso = 0; // soma das pausas já postas

    for (const [i, c] of roteiro.cenas.entries()) {
      const aln = mapa.get(c.id);
      const corte = c.pausa ? escolherCorteDaVoz(audio, roteiro.cenas, i, potencias) : null;
      if (c.pausa && !corte) console.warn(`[AVISO] Cena "${c.id}": sem 40 ms de silêncio entre as falas. A pausa desta cena não entra.`);
      const pausa = corte ? paraFrames(c.pausa!) : 0;
      const iniFrame = aln ? paraFrames(aln.inicio_s) : cursorFrame;
      const fimFrame = aln
        ? Math.max(iniFrame + Math.round(fps * 0.5), paraFrames(aln.fim_s))
        : iniFrame + paraFrames(c.duracao_min ?? RITMO_PADRAO.cenaSemFalaPadraoS);
      const durFrames = fimFrame - iniFrame;

      cenasTl.push({
        id: c.id,
        tipo: c.tipo,
        transicao: transicaoDe(c),
        params: c.params,
        inicio: iniFrame + atraso,
        duracao: durFrames + pausa,
      });
      duracoesDaFala.push(durFrames);

      const textoCena = c.falas.map((f) => f.texto).join(' ').trim();
      if (textoCena && aln) {
        const iniFala = Math.max(iniFrame, paraFrames(aln.fala_inicio_s));
        const fimFala = Math.min(fimFrame, Math.max(iniFala + 1, paraFrames(aln.fala_fim_s)));
        const palavrasRel: PalavraAlinhada[] = (aln.palavras ?? []).map((p) =>
          p ? [Math.max(0, paraFrames(p[0]) - iniFala), Math.max(1, paraFrames(p[1]) - iniFala)] : null,
        );
        falasTl.push({
          id: `${c.id}_0`,
          arquivo: audio.arquivoAbsoluto,
          quem: c.falas[0]?.quem ?? 'narrador',
          texto: textoCena,
          inicio: iniFala + atraso,
          duracao: Math.max(1, fimFala - iniFala),
          palavras: palavrasRel,
        });
      }
      if (pausa) {
        if (textoCena) limitarLegendaAntesDaPausa(falasTl.at(-1), fps);
        // Cena muda pode passar do começo da fala seguinte: a pausa começa antes dela.
        pausas.push({ inicio: Math.min(fimFrame, paraFrames(corte!.proxima_fala_s)) + atraso, duracao: pausa, voz_s: corte!.voz_s });
        atraso += pausa;
      }
      cursorFrame = fimFrame;
    }

    const duracaoTotal = Math.max(cursorFrame, paraFrames(audio.duracao_s)) + atraso;
    if (cenasTl.length > 0 && cenasTl[cenasTl.length - 1].inicio + cenasTl[cenasTl.length - 1].duracao < duracaoTotal) {
      const ult = cenasTl[cenasTl.length - 1];
      ult.duracao = duracaoTotal - ult.inicio;
    }

    return acrescentarSomDoFilme({
      titulo: roteiro.titulo,
      perfil: perfil.id,
      formato: roteiro.formato,
      duracao: Math.max(1, duracaoTotal),
      tema: perfil.tema,
      legenda: perfil.legenda,
      legendas: roteiro.legendas,
      ...(roteiro.canal ? { canal: roteiro.canal } : {}),
      ...(perfil.sobreposicao ? { sobreposicao: perfil.sobreposicao } : {}),
      grao_1080p: perfil.grao_1080p,
      vinheta: perfil.vinheta,
      ...filme,
      audio_unico: audio.arquivoAbsoluto,
      metodo_alinhamento: audio.metodo,
      ...(pausas.length ? { pausas } : {}),
      ...(roteiro.musica ? { musica: roteiro.musica } : {}),
      cenas: marcarRepeticoes(cenasTl),
      falas: falasTl,
      sons: montarSons(),
    }, roteiro, resolverSom);
  }

  // Modo TTS por fala ou Modo Sem Voz
  let cursor = 0;
  for (const c of roteiro.cenas) {
    const inicioCena = cursor;
    if (audio.modo === 'tts' && c.falas.length > 0) {
      cursor += paraFrames(RITMO_PADRAO.pausaInicialS);
      c.falas.forEach((f, idx) => {
        const idFala = `${c.id}_${idx}`;
        const clipe = audio.clipes[idFala];
        if (!clipe) throw new Error(`Áudio TTS ausente para a fala "${idFala}".`);
        const pausa = idx === 0 ? (f.pausa_antes ?? 0) : (f.pausa_antes ?? RITMO_PADRAO.intervaloS);
        cursor = Math.max(inicioCena, cursor + paraFrames(pausa));
        const durFala = Math.max(1, paraFrames(clipe.duracao));
        const palavrasFrame: PalavraAlinhada[] | undefined = clipe.palavras?.map((p) =>
          p ? [paraFrames(p[0]), paraFrames(p[1])] : null,
        );
        falasTl.push({
          id: idFala,
          arquivo: clipe.arquivoAbsoluto,
          quem: f.quem,
          texto: f.texto,
          inicio: cursor,
          duracao: durFala,
          ...(palavrasFrame ? { palavras: palavrasFrame } : {}),
        });
        cursor += durFala;
      });
      cursor += paraFrames(RITMO_PADRAO.pausaFinalS);
    }

    const minimoFrames = paraFrames(
      c.duracao_min ?? (c.falas.length > 0 && audio.modo === 'tts' ? 0 : RITMO_PADRAO.cenaSemFalaPadraoS),
    );
    const pausa = paraFrames(c.pausa ?? 0);
    const semPausa = Math.max(cursor - inicioCena, minimoFrames, 1);
    const duracaoCena = semPausa + pausa;
    if (pausa) {
      if (audio.modo === 'tts' && c.falas.length > 0) limitarLegendaAntesDaPausa(falasTl.at(-1), fps);
      pausas.push({ inicio: inicioCena + semPausa, duracao: pausa });
    }
    duracoesDaFala.push(semPausa);
    cursor = inicioCena + duracaoCena;

    cenasTl.push({
      id: c.id,
      tipo: c.tipo,
      transicao: transicaoDe(c),
      params: c.params,
      inicio: inicioCena,
      duracao: duracaoCena,
    });
  }

  return acrescentarSomDoFilme({
    titulo: roteiro.titulo,
    perfil: perfil.id,
    formato: roteiro.formato,
    duracao: Math.max(1, cursor),
    tema: perfil.tema,
    legenda: perfil.legenda,
    legendas: roteiro.legendas,
    ...(roteiro.canal ? { canal: roteiro.canal } : {}),
    ...(perfil.sobreposicao ? { sobreposicao: perfil.sobreposicao } : {}),
    grao_1080p: perfil.grao_1080p,
    vinheta: perfil.vinheta,
    ...filme,
    ...(roteiro.musica ? { musica: roteiro.musica } : {}),
    ...(pausas.length ? { pausas } : {}),
    cenas: marcarRepeticoes(cenasTl),
    falas: falasTl,
    sons: montarSons(),
  }, roteiro, resolverSom);
}
