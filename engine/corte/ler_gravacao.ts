import { readFileSync } from 'node:fs';
import { executarProcesso } from '../ambiente/processos.ts';
import { FalhaDeExtracao } from '../audio/bruto/falha_de_extracao.ts';
import { lerOrigem, SO_ARQUIVOS_LOCAIS, type OrigemLida } from '../audio/bruto/ler_origem.ts';
import { exigirOriginal, reconhecerArquivoDaLive, type Live } from '../live/ler_live.ts';
import { FalhaDeCorte, FalhaDoOriginal, type Intervalo, type PalavraDoCorte } from './tipos.ts';

const NOME_DAS_PALAVRAS = /^palavras_[0-9a-f]{12}\.json$/;
const TRANSFERENCIAS_HDR = new Set(['smpte2084', 'arib-std-b67']);
const ALTURA_DE_ALTA_DEFINICAO = 720;
// Só nestes a busca cai no instante pedido. No MPEG-TS ela cai no quadro-chave seguinte e perde o começo.
const FORMATOS_COM_BUSCA_EXATA = new Set(['mov', 'matroska', 'flv']);

export type Gravacao = {
  palavras: PalavraDoCorte[];
  risos: Intervalo[];
  live: Live;
  arquivo_de_palavras: string; // relativo à pasta da live
  lida: OrigemLida;
  matriz_de_cor: string;
  aceita_busca: boolean; // se não, o original é lido desde o começo
};

function lerJson(arquivo: string): unknown {
  try {
    return JSON.parse(readFileSync(arquivo, 'utf-8'));
  } catch {
    return undefined;
  }
}

const temTempos = (item: unknown): boolean => {
  const { de, ate } = (item ?? {}) as Partial<Intervalo>;
  return Number.isFinite(de) && Number.isFinite(ate);
};

function lerPalavras(arquivo: string) {
  const invalidas = new FalhaDeCorte('palavras_invalidas', 'Só valem as palavras que audio-transcrever grava.');
  const achado = reconhecerArquivoDaLive(arquivo, 'transcricao', NOME_DAS_PALAVRAS);
  if (!achado) throw invalidas;
  const conteudo = lerJson(achado.caminho) as { palavras?: PalavraDoCorte[]; risos?: Intervalo[] } | undefined;
  const { palavras, risos } = conteudo ?? {};
  const validas = Array.isArray(palavras) && palavras.every((p) => temTempos(p) && typeof p.texto === 'string');
  if (!validas || !Array.isArray(risos) || !risos.every(temTempos)) throw invalidas;
  return { palavras, risos, live: achado.live, arquivo_de_palavras: `transcricao/${achado.nome}` };
}

// Sem a marca no arquivo, vale o costume: BT.709 em alta definição e BT.601 abaixo.
function escolherMatriz({ color_space, height }: Record<string, unknown>): string {
  if (color_space === 'bt709') return 'bt709';
  if (color_space === 'bt470bg' || color_space === 'smpte170m') return 'bt601';
  return Number(height) >= ALTURA_DE_ALTA_DEFINICAO ? 'bt709' : 'bt601';
}

// Recusa HDR e diz como ler o original.
async function lerVideo(caminho: string): Promise<Pick<Gravacao, 'matriz_de_cor' | 'aceita_busca'>> {
  const r = await executarProcesso('ffprobe', [
    '-v', 'error', ...SO_ARQUIVOS_LOCAIS, '-select_streams', 'V:0',
    '-show_entries', 'stream=color_transfer,color_space,height:format=format_name', '-of', 'json', caminho,
  ]);
  const sondagem = JSON.parse(r.saida || '{}') as { streams?: Record<string, unknown>[]; format?: { format_name?: string } };
  const video = sondagem.streams?.[0];
  if (!video) throw new FalhaDeCorte('sem_imagem', 'O original não tem vídeo.');
  if (TRANSFERENCIAS_HDR.has(String(video.color_transfer))) {
    throw new FalhaDeCorte('video_hdr', 'O original é HDR.');
  }
  const formatos = sondagem.format?.format_name?.split(',') ?? [];
  return {
    matriz_de_cor: escolherMatriz(video),
    aceita_busca: formatos.some((formato) => FORMATOS_COM_BUSCA_EXATA.has(formato)),
  };
}

async function lerOriginal(caminho: string): Promise<OrigemLida> {
  try {
    return await lerOrigem(caminho);
  } catch (falha) {
    if (falha instanceof FalhaDeExtracao) throw new FalhaDoOriginal(falha, caminho);
    throw falha;
  }
}

export async function lerGravacao(arquivoDePalavras: string): Promise<Gravacao> {
  const { live, ...lidas } = lerPalavras(arquivoDePalavras);
  const lida = await lerOriginal(exigirOriginal(live));
  if (lida.origem.largura === null) throw new FalhaDeCorte('sem_imagem', 'O original não tem vídeo.');
  return { ...lidas, live, lida, ...(await lerVideo(lida.origem.caminho)) };
}
