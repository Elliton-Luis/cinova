import { executarProcesso } from '../../ambiente/processos.ts';
import { FalhaDeExtracao } from './falha_de_extracao.ts';

const VOLTA_MAXIMA_S = 1;
// O contador de tempo do MPEG-TS tem 33 bits a 90 kHz e recomeça sozinho depois de 26,5 h.
const PERIODO_DO_CONTADOR_S = 2 ** 33 / 90_000;
const FOLGA_DO_PERIODO_S = 60;

// Num `.ts` emendado o tempo recomeça, e o FFmpeg descarta o áudio repetido sem avisar.
export async function conferirTempoDoTs(caminho: string, opcoesDeEntrada: string[]): Promise<void> {
  const r = await executarProcesso('ffprobe', [
    '-v', 'error', ...opcoesDeEntrada, '-select_streams', 'a',
    '-show_entries', 'packet=stream_index,pts_time', '-of', 'csv=p=0', caminho,
  ]);
  if (r.codigo !== 0) throw new FalhaDeExtracao('arquivo_invalido', 'O FFmpeg não conseguiu ler o áudio.');
  const anteriores = new Map<string, number>();
  for (const linha of r.saida.split('\n')) {
    const [faixa, texto] = linha.split(',');
    const instante = Number(texto);
    if (!Number.isFinite(instante)) continue;
    const volta = (anteriores.get(faixa!) ?? instante) - instante;
    if (volta > VOLTA_MAXIMA_S && Math.abs(volta - PERIODO_DO_CONTADOR_S) > FOLGA_DO_PERIODO_S) {
      throw new FalhaDeExtracao('tempo_quebrado', 'O tempo do áudio recomeça no meio: o som sairia incompleto.');
    }
    anteriores.set(faixa!, instante);
  }
}
