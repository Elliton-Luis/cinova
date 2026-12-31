// Consulta um trabalho que já existe até a transcrição ficar pronta. Nunca envia áudio.
import { baixarTranscricao, consultarEstado, type Acesso, type Consulta } from '../../engine/transcricao/speechmatics.ts';
import { apagarTrabalho, lerTrabalho } from '../../engine/transcricao/trabalho_pendente.ts';
import { lerEstado, traduzirTranscricao } from '../../engine/transcricao/traduzir_speechmatics.ts';
import type { Palavra, Riso } from '../../engine/transcricao/tipos.ts';
import { chaveRecusada, passouDoPrazo, servicoFalhou, trabalhoPerdido, trabalhoRecusado } from './falhas_da_transcricao.ts';

const INTERVALO_DA_CONSULTA_MS = 5_000;
const PRAZO_DO_TRABALHO_MS = 30 * 60_000;
const FALHAS_SEGUIDAS_ACEITAS = 3;

export type Relogio = { esperar: (ms: number) => Promise<unknown>; agora: () => number };

export type Espera = Relogio & { acesso: Acesso; trabalho: string; arquivoDoTrabalho: string; inicio_s: number };

type Passo =
  | { pronto: { palavras: Palavra[]; risos: Riso[] } }
  | { andando: true }
  | { falhou: number | undefined };

// O serviço não vai entregar este trabalho: a marca sai, e o próximo pedido pode enviar.
function desistirDoTrabalho({ arquivoDoTrabalho, trabalho }: Espera, erro: Error): never {
  const marca = lerTrabalho(arquivoDoTrabalho);
  if (marca?.estado === 'enviado' && marca.trabalho === trabalho) apagarTrabalho(arquivoDoTrabalho);
  throw erro;
}

function lerCorpo(espera: Espera, consulta: Consulta): { corpo: unknown } | { falhou: number | undefined } {
  if (consulta.tipo === 'chave_recusada') throw chaveRecusada();
  if (consulta.tipo === 'perdido') desistirDoTrabalho(espera, trabalhoPerdido());
  return consulta.tipo === 'corpo' ? { corpo: consulta.corpo } : { falhou: consulta.http };
}

async function darUmPasso(espera: Espera): Promise<Passo> {
  const { acesso, trabalho, inicio_s } = espera;
  const resposta = lerCorpo(espera, await consultarEstado(acesso, trabalho));
  if ('falhou' in resposta) return resposta;
  const estado = lerEstado(resposta.corpo);
  if (estado === 'running') return { andando: true };
  if (estado === 'rejected') desistirDoTrabalho(espera, trabalhoRecusado());
  if (estado === 'deleted' || estado === 'expired') desistirDoTrabalho(espera, trabalhoPerdido());
  if (estado !== 'done') return { falhou: 200 };
  const baixada = lerCorpo(espera, await baixarTranscricao(acesso, trabalho));
  if ('falhou' in baixada) return baixada;
  const pronto = traduzirTranscricao(baixada.corpo, inicio_s);
  return pronto ? { pronto } : { falhou: 200 };
}

export async function esperarTranscricao(espera: Espera): Promise<{ palavras: Palavra[]; risos: Riso[] }> {
  const limite = espera.agora() + PRAZO_DO_TRABALHO_MS;
  let falhasSeguidas = 0;
  for (;;) {
    const passo = await darUmPasso(espera);
    if ('pronto' in passo) return passo.pronto;
    falhasSeguidas = 'falhou' in passo ? falhasSeguidas + 1 : 0;
    if ('falhou' in passo && falhasSeguidas >= FALHAS_SEGUIDAS_ACEITAS) throw servicoFalhou(passo.falhou);
    if (espera.agora() >= limite) throw passouDoPrazo();
    await espera.esperar(INTERVALO_DA_CONSULTA_MS);
  }
}
