// Junta o que o `plano` mostra, sem gravar nada: tempo real com o áudio já alinhado, ou estimado.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { lerAlinhamentoEmCache, type ResultadoAudioVoz } from '../audio/adaptadores_voz.ts';
import { montarTimelineProjeto } from '../audio/timeline.ts';
import { lerVozDasPausas } from '../audio/pausas_na_timeline.ts';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto, ModoVozProjeto, PerfilVideo, RoteiroParsed, TimelineProjeto } from '../contratos.ts';
import { aplicarVinculosDeImagens, descartarImagensInutilizaveis } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { IDIOMA_PADRAO, normalizarIdioma } from '../roteiro/idiomas.ts';
import { dividirPalavras } from '../roteiro/palavras.ts';
import { interpretarRoteiro } from '../roteiro/parser.ts';
import { carregarManifestoPorId } from './orquestrador.ts';
import { calcularHashAudio, lerTimelineEmCache, localizarAudioOriginal } from './timeline_do_projeto.ts';

// Narração em pt-br dos exemplos com voz: de 2,4 a 2,9 palavras por segundo.
const PALAVRAS_POR_SEGUNDO = 2.5;

export type BaseDoPlano = {
  roteiro: RoteiroParsed;
  perfil: PerfilVideo;
  idioma: string;
  modoVoz: ModoVozProjeto;
  pasta: string;
  timeline: TimelineProjeto;
  tempoEstimado: boolean;
};

function estimarAudio(roteiro: RoteiroParsed, modoVoz: ModoVozProjeto, idioma: string): ResultadoAudioVoz {
  if (modoVoz === 'sem_voz') return { modo: 'sem_voz' };
  const clipes = Object.fromEntries(
    roteiro.cenas.flatMap((c) =>
      c.falas.map((f, i) => {
        const termos = dividirPalavras(f.texto, idioma);
        const duracao = termos.length / PALAVRAS_POR_SEGUNDO;
        // Sem o tempo de cada palavra, nenhum `quando_` seria achado na estimativa.
        const palavras = termos.map((_, k): [number, number] => [k / PALAVRAS_POR_SEGUNDO, (k + 1) / PALAVRAS_POR_SEGUNDO]);
        return [`${c.id}_${i}`, { arquivoRelInterm: '', arquivoAbsoluto: '', duracao, palavras }];
      }),
    ),
  );
  return { modo: 'tts', clipes };
}

const montarSemSons = (roteiro: RoteiroParsed, perfil: PerfilVideo, audio: ResultadoAudioVoz, potencias: number[] | null = null): TimelineProjeto =>
  montarTimelineProjeto(roteiro, perfil, audio, (som) => som, potencias);

async function lerTempoReal(manifesto: ManifestoProjeto, texto: string, roteiro: RoteiroParsed, perfil: PerfilVideo, pasta: string): Promise<TimelineProjeto | null> {
  const audio = localizarAudioOriginal(manifesto, roteiro, pasta);
  if (manifesto.modo_voz === 'externo') {
    if (!audio || !existsSync(audio)) return null;
    const alinhado = lerAlinhamentoEmCache(roteiro, audio, path.join(pasta, 'intermediarios'), manifesto.idioma);
    return alinhado ? montarSemSons(roteiro, perfil, alinhado, await lerVozDasPausas(roteiro.cenas, alinhado)) : null;
  }
  return lerTimelineEmCache(manifesto, calcularHashAudio(texto, roteiro, manifesto, perfil, pasta), roteiro, pasta);
}

export async function montarBaseDoProjeto(idProjeto: string): Promise<BaseDoPlano> {
  const manifesto = carregarManifestoPorId(idProjeto);
  const perfil = carregarPerfil(manifesto.perfil);
  const pasta = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const texto = readFileSync(path.join(pasta, manifesto.caminhos.roteiro), 'utf-8');
  const roteiro = interpretarRoteiro(texto, { perfilPadrao: perfil.id, proporcaoForcada: manifesto.proporcao });
  aplicarVinculosDeImagens(roteiro, manifesto.imagens_por_cena);
  const idioma = normalizarIdioma(roteiro.idioma ?? manifesto.idioma);
  // O `conferir` descarta a imagem inutilizável antes do áudio; a tabela continua a mostrar o nome dela.
  const doAudio = structuredClone(roteiro);
  descartarImagensInutilizaveis(doAudio, pasta);
  const real = await lerTempoReal({ ...manifesto, idioma }, texto, doAudio, perfil, pasta);
  const timeline = real ?? montarSemSons(roteiro, perfil, estimarAudio(roteiro, manifesto.modo_voz, idioma));
  // Sem voz, a duração escrita no roteiro é a real.
  const tempoEstimado = !real && manifesto.modo_voz !== 'sem_voz';
  return { roteiro, perfil, idioma, modoVoz: manifesto.modo_voz, pasta, timeline, tempoEstimado };
}

export function montarBaseDoRoteiro(roteiro: RoteiroParsed, perfil: PerfilVideo, modoVoz: ModoVozProjeto, pasta: string): BaseDoPlano {
  const idioma = roteiro.idioma ?? IDIOMA_PADRAO;
  const timeline = montarSemSons(roteiro, perfil, estimarAudio(roteiro, modoVoz, idioma));
  return { roteiro, perfil, idioma, modoVoz, pasta, timeline, tempoEstimado: modoVoz !== 'sem_voz' };
}
