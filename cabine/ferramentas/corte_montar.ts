import { montarCorte } from '../../engine/corte/montar.ts';
import { FalhaDeCorte, FalhaDoOriginal, type CodigoDoCorte } from '../../engine/corte/tipos.ts';
import { ensinarACorrigir } from './como_corrigir_a_extracao.ts';
import { ESTILO_DO_CORTE } from './estilo_do_corte.ts';
import { FalhaDaFerramenta } from './falha.ts';
import { traduzirFalhaDaLive } from './falhas_da_live.ts';
import type { Contexto, Entrada, Ferramenta, Retorno } from './tipos.ts';

const LETRAS_DO_TITULO = 40;
const AVISO_FIXO = 'Ninguém assistiu a este vídeo.';

const COMO_CORRIGIR: Record<CodigoDoCorte, string> = {
  palavras_invalidas: 'Use o arquivo `palavras_….json` que audio-transcrever gravou em lives/<pasta>/transcricao/.',
  sem_palavras: 'Escolha um `de_s` e um `ate_s` onde alguém fala.',
  sem_imagem: 'Use uma gravação com vídeo.',
  video_hdr: 'Converta o original para SDR antes do corte.',
  trecho_invalido: 'Use `de_s` menor que `ate_s`, dentro do original, com até 180 s de vídeo.',
  titulo_longo: 'Encurte o título, ou quebre as linhas com `|`.',
  mascara_invalida: 'Ponha em marcas/<marca>/ um PNG de 1080x1920 com fundo transparente e passe só o nome dele.',
  ffmpeg_parado: 'Execute de novo. Se repetir, confira se o original toca até o fim e se o disco tem espaço.',
};

function lerTitulo(titulo: string): string {
  const partes = titulo.split('|');
  const letras = [...partes.join('')].length;
  if (partes.length > 2 || letras > LETRAS_DO_TITULO || !partes.join('').trim()) {
    throw new FalhaDaFerramenta(
      'valor_invalido',
      '--titulo: valor fora da regra.',
      `Use até ${LETRAS_DO_TITULO} letras e, no máximo, um \`|\`.`,
    );
  }
  return titulo;
}

async function executar(entrada: Entrada, contexto: Contexto): Promise<Retorno> {
  const titulo = lerTitulo(entrada.titulo as string);
  try {
    const { avisos, ...resultado } = await montarCorte({
      palavras: entrada.palavras as string,
      titulo,
      de_s: entrada.de_s as number | undefined,
      ate_s: entrada.ate_s as number | undefined,
      mascara: entrada.mascara as string | undefined,
      estilo: ESTILO_DO_CORTE,
      progresso: contexto.progresso,
    });
    return {
      resultado,
      avisos: [...avisos, AVISO_FIXO],
      proximo: `Peça ao usuário para assistir a "${resultado.video}".`,
    };
  } catch (falha) {
    if (falha instanceof FalhaDeCorte) {
      throw new FalhaDaFerramenta(falha.codigo, falha.message, COMO_CORRIGIR[falha.codigo]);
    }
    if (falha instanceof FalhaDoOriginal) {
      const { codigo } = falha.falha;
      throw new FalhaDaFerramenta(codigo, falha.message, ensinarACorrigir(codigo, falha.arquivo));
    }
    throw traduzirFalhaDaLive(falha);
  }
}

export const corteMontar: Ferramenta = {
  nome: 'corte-montar',
  descricao: 'Monta o corte em pé, com título e legenda, a partir das palavras de um vídeo.',
  parametros: [
    { nome: 'palavras', tipo: 'arquivo', obrigatorio: true, descricao: 'O arquivo que audio-transcrever gravou.' },
    { nome: 'titulo', tipo: 'texto', obrigatorio: true, descricao: 'Até 40 letras. `|` quebra a linha.' },
    { nome: 'de_s', tipo: 'numero', minimo: 0, descricao: 'Começo no vídeo original, em segundos.' },
    { nome: 'ate_s', tipo: 'numero', minimo: 0, descricao: 'Fim no vídeo original, em segundos.' },
    { nome: 'mascara', tipo: 'texto', descricao: 'Nome de um PNG em marcas/<marca da live>/. Sem ele, mascara.png.' },
  ],
  exemplo: 'npm run -s cli -- corte-montar --palavras=lives/<pasta>/transcricao/palavras_<chave>.json --titulo="O BICHO|BATEU A PORTA"',
  gasta: false,
  executar,
};
