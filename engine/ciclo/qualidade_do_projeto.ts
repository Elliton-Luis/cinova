import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { rodarFfmpeg } from '../audio/grafo_ffmpeg.ts';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto, PerfilVideo, RoteiroParsed, TimelineProjeto } from '../contratos.ts';
import { aplicarVinculosDeImagens, descartarImagensInutilizaveis, listarCenasSemImagem } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { avaliarQualidadeProjeto } from '../render/qualidade.ts';
import { normalizarIdioma } from '../roteiro/idiomas.ts';
import { lerTranscricaoDoProjeto, listarItensDaFala } from './transcricao_do_projeto.ts';
import {
  calcularHashAudio,
  lerRoteiroDoProjeto,
  lerTimelineEmCache,
  mixarTimelineDoProjeto,
  montarTimelineDoProjeto,
  salvarTimelineEmCache,
} from './timeline_do_projeto.ts';
import { assinarRegrasDeTempo } from './versao_dos_tempos.ts';

export async function registrarQualidade(
  manifesto: ManifestoProjeto,
  opcoes: {
    caminhoVideoMp4: string;
    alvo: 'previa' | 'final';
    escalaEsperada: number;
    roteiro: RoteiroParsed;
    timeline: TimelineProjeto;
    perfil: PerfilVideo;
    cenasSemImagem: string[];
    timelineNaoEDoVideo?: boolean;
  },
): Promise<void> {
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const idioma = normalizarIdioma(opcoes.roteiro.idioma ?? manifesto.idioma);
  const relatorio = await avaliarQualidadeProjeto({
    ...opcoes,
    itensDaFala: listarItensDaFala(opcoes.roteiro, lerTranscricaoDoProjeto(pastaAbs), idioma),
    caminhoAudioWav: path.join(pastaAbs, 'audio_final.wav'),
    modoVoz: manifesto.modo_voz,
    salvarEmJson: path.join(pastaAbs, 'qualidade.json'),
  });

  manifesto.qualidade = relatorio;
  manifesto.caminhos.qualidade_json = 'qualidade.json';
  manifesto.etapas.qualidade = {
    status: relatorio.aprovavel ? 'concluido' : 'erro',
    progresso_pct: 100,
    concluido_em: new Date().toISOString(),
    detalhe: relatorio.aprovavel
      ? `Aprovável (${relatorio.itens.filter((i) => i.status === 'ok').length} verificações OK). Aguardando aprovação final.`
      : 'Foram encontradas falhas nos critérios de qualidade. Revise antes de aprovar.',
  };
}

// Verdadeiro quando o relatório é de prévia ou é mais velho que o vídeo final.
export function precisaReavaliarFinal(manifesto: ManifestoProjeto): boolean {
  const relatorio = manifesto.qualidade;
  return (
    relatorio?.alvo_avaliado !== 'final' || relatorio.avaliado_em < (manifesto.etapas.final.concluido_em ?? '')
  );
}

// Avalia o MP4 final existente sem renderizar. Só vale depois de verificarFinalAtualizado.
export async function reavaliarVideoFinal(manifesto: ManifestoProjeto): Promise<void> {
  const perfil = carregarPerfil(manifesto.perfil);
  const pastaAbs = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  mkdirSync(path.join(pastaAbs, 'intermediarios'), { recursive: true });
  const { textoRoteiro, roteiro } = lerRoteiroDoProjeto(manifesto, perfil, pastaAbs);
  aplicarVinculosDeImagens(roteiro, manifesto.imagens_por_cena);
  // Como na prévia e no final: a imagem sem arquivo não conta no hash nem nos sons.
  descartarImagensInutilizaveis(roteiro, pastaAbs);

  const videoFinal = path.join(RAIZ_DADOS, manifesto.caminhos.output_final_mp4!);
  const audioFinal = path.join(pastaAbs, 'audio_final.wav');
  // Sem versão guardada, o final conta como feito com regras antigas.
  const regrasAntigas = (manifesto.etapas.final.versao_dos_tempos ?? '') !== assinarRegrasDeTempo(roteiro, perfil);
  const hashAudioIn = calcularHashAudio(textoRoteiro, roteiro, manifesto, perfil, pastaAbs);
  let timeline = lerTimelineEmCache(manifesto, hashAudioIn, roteiro, pastaAbs);
  if (regrasAntigas) {
    // Uma mixagem nova teria outros sons: o áudio sai do MP4, e a timeline serve só de formato e falas.
    timeline ??= await montarTimelineDoProjeto(manifesto, roteiro, perfil, pastaAbs);
    await rodarFfmpeg(['-i', videoFinal, '-vn', '-ar', '48000', '-ac', '2', '-c:a', 'pcm_f32le', audioFinal]);
    // O wav já não é o da etapa de áudio: o próximo render mixa de novo.
    manifesto.etapas.audio = { ...manifesto.etapas.audio, hash_entrada: undefined };
  } else if (!timeline) {
    // O audio_final.wav pode ser de uma prévia posterior: mixa de novo com as entradas do vídeo final.
    timeline = await montarTimelineDoProjeto(manifesto, roteiro, perfil, pastaAbs);
    await mixarTimelineDoProjeto(timeline, roteiro, perfil, pastaAbs, audioFinal);
    salvarTimelineEmCache(timeline, pastaAbs);
    manifesto.etapas.audio = { ...manifesto.etapas.audio, status: 'concluido', hash_entrada: hashAudioIn };
  }

  await registrarQualidade(manifesto, {
    caminhoVideoMp4: videoFinal,
    timelineNaoEDoVideo: regrasAntigas,
    alvo: 'final',
    escalaEsperada: 1,
    roteiro,
    timeline,
    perfil,
    cenasSemImagem: listarCenasSemImagem(roteiro, pastaAbs),
  });
}
