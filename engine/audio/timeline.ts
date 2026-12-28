import type {
  CenaRoteiro,
  CenaTimeline,
  FalaTimeline,
  PalavraAlinhada,
  PerfilVideo,
  RoteiroParsed,
  TimelineProjeto,
} from '../contratos.ts';
import type { ResultadoAudioVoz } from './adaptadores_voz.ts';
import { listarSonsDaTimeline, type CenaComSom } from './sons_da_timeline.ts';

export const RITMO_PADRAO = {
  pausaInicialS: 0.25,
  intervaloS: 0.22,
  pausaFinalS: 0.35,
  cenaSemFalaPadraoS: 3.5,
};

export function listarNomesSonsRoteiro(roteiro: RoteiroParsed, perfil: PerfilVideo): string[] {
  const nomes = new Set<string>();
  for (const c of roteiro.cenas) {
    if (c.sons.length > 0) {
      for (const s of c.sons) nomes.add(s.som);
    } else {
      for (const r of perfil.foley_padrao[c.tipo] ?? []) nomes.add(r.som);
    }
  }
  return [...nomes].sort();
}

export function montarTimelineProjeto(
  roteiro: RoteiroParsed,
  perfil: PerfilVideo,
  audio: ResultadoAudioVoz,
  resolverSom: (nome: string) => string,
): TimelineProjeto {
  const fps = roteiro.formato.fps;
  const paraFrames = (s: number) => Math.round(s * fps);

  const cenasTl: CenaTimeline[] = [];
  const falasTl: FalaTimeline[] = [];
  const montarSons = (duracoesDaFala: number[]) =>
    listarSonsDaTimeline(
      cenasTl.map((timeline, i): CenaComSom => ({ roteiro: roteiro.cenas[i], timeline, duracaoDaFala: duracoesDaFala[i] })),
      falasTl,
      { fps, perfil, resolverSom },
    );

  if (audio.modo === 'externo') {
    const mapa = new Map(audio.cenas.map((c) => [c.id, c]));
    let cursorFrame = 0;

    for (const c of roteiro.cenas) {
      const aln = mapa.get(c.id);
      const iniFrame = aln ? paraFrames(aln.inicio_s) : cursorFrame;
      const fimFrame = aln
        ? Math.max(iniFrame + Math.round(fps * 0.5), paraFrames(aln.fim_s))
        : iniFrame + paraFrames(c.duracao_min ?? RITMO_PADRAO.cenaSemFalaPadraoS);
      const durFrames = fimFrame - iniFrame;

      cenasTl.push({
        id: c.id,
        tipo: c.tipo,
        transicao: c.transicao ?? perfil.transicao_padrao,
        params: c.params,
        inicio: iniFrame,
        duracao: durFrames,
      });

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
          inicio: iniFala,
          duracao: Math.max(1, fimFala - iniFala),
          palavras: palavrasRel,
        });
      }
      cursorFrame = fimFrame;
    }

    const duracaoTotal = Math.max(cursorFrame, paraFrames(audio.duracao_s));
    const duracoesDaFala = cenasTl.map((c) => c.duracao);
    if (cenasTl.length > 0 && cenasTl[cenasTl.length - 1].inicio + cenasTl[cenasTl.length - 1].duracao < duracaoTotal) {
      const ult = cenasTl[cenasTl.length - 1];
      ult.duracao = duracaoTotal - ult.inicio;
    }

    return {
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
      audio_unico: audio.arquivoAbsoluto,
      metodo_alinhamento: audio.metodo,
      ...(roteiro.musica ? { musica: roteiro.musica } : {}),
      cenas: cenasTl,
      falas: falasTl,
      sons: montarSons(duracoesDaFala),
    };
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
    const duracaoCena = Math.max(cursor - inicioCena, minimoFrames, 1);
    cursor = inicioCena + duracaoCena;

    cenasTl.push({
      id: c.id,
      tipo: c.tipo,
      transicao: c.transicao ?? perfil.transicao_padrao,
      params: c.params,
      inicio: inicioCena,
      duracao: duracaoCena,
    });
  }

  return {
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
    ...(roteiro.musica ? { musica: roteiro.musica } : {}),
    cenas: cenasTl,
    falas: falasTl,
    sons: montarSons(cenasTl.map((c) => c.duracao)),
  };
}
