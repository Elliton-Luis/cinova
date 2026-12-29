import type { ItemVerificacaoQualidade, PerfilVideo, TimelineProjeto } from '../contratos.ts';
import { listarAvisosDeRitmoDoTexto } from '../roteiro/avisos_de_ritmo.ts';

type Medidas = {
  true_peak_dbtp: number | null;
  lufs_integrado: number | null;
  brilho_medio_yavg: number | null;
};

const aviso = (
  codigo: string,
  categoria: ItemVerificacaoQualidade['categoria'],
  mensagem: string,
): ItemVerificacaoQualidade => ({ codigo, categoria, status: 'aviso', mensagem });

export function listarAvisosDeQualidade(
  timeline: TimelineProjeto,
  medidas: Medidas,
  cenasSemImagem: string[],
  timelineNaoEDoVideo = false,
): ItemVerificacaoQualidade[] {
  const itens = cenasSemImagem.map((id) => aviso('midia_imagem_ausente', 'video', `Cena "${id}" está sem imagem.`));
  if (timelineNaoEDoVideo) {
    const nao = 'margem fala×fundo, ritmo do texto, efeitos sonoros e música abaixo da voz';
    itens.push(aviso('medidas_nao_feitas', 'audio', `Não medidos: ${nao}. O vídeo final é de antes das regras de tempo atuais.`));
  } else {
    itens.push(...listarAvisosDeRitmoDoTexto(timeline).map((m) => aviso('ritmo_do_texto', 'video', m)));
  }
  if (timeline.metodo_alinhamento === 'proporcional') {
    itens.push(
      aviso(
        'audio_sincronia_estimada',
        'audio',
        'Sincronia das palavras estimada, sem alinhamento fonético. Confira as legendas ouvindo o vídeo.',
      ),
    );
  }

  const temSomEsperado = Boolean(
    timeline.falas.length || timeline.audio_unico || timeline.sons.length || timeline.sons_do_filme || timeline.musica,
  );
  const ausentes: [boolean, ItemVerificacaoQualidade['categoria'], string][] = [
    [temSomEsperado && medidas.true_peak_dbtp === null, 'audio', 'o True Peak'],
    [temSomEsperado && medidas.lufs_integrado === null, 'audio', 'o LUFS'],
    [medidas.brilho_medio_yavg === null, 'video', 'o brilho'],
  ];
  for (const [ausente, categoria, medida] of ausentes) {
    if (ausente) itens.push(aviso('medicao_ausente', categoria, `Não foi possível medir ${medida}.`));
  }
  return itens;
}

// Só perfis com `mixagem`: quantos efeitos o vídeo tem e quanto a música fica abaixo da voz.
export function listarItensDeSom(timeline: TimelineProjeto, perfil: PerfilVideo): ItemVerificacaoQualidade[] {
  if (!perfil.mixagem) return [];
  const item = (codigo: string, mensagem: string, valor: number): ItemVerificacaoQualidade => ({
    codigo, categoria: 'audio', status: 'ok', mensagem, valor_medido: valor,
  });
  const itens = [item('audio_efeitos', `O vídeo tem ${timeline.sons.length} efeitos sonoros.`, timeline.sons.length)];
  const db = timeline.musica_abaixo_da_voz_db;
  if (typeof db === 'number') {
    itens.push(item('audio_musica_abaixo_da_voz', `A música fica ${db.toFixed(1)} dB abaixo da voz durante a fala.`, db));
  }
  return itens;
}
