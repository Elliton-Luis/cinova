// A única porta de envio: só envia quem criou a marca do trabalho.
import { processoVive } from '../../engine/ambiente/processo_vivo.ts';
import { criarTrabalho, type Acesso } from '../../engine/transcricao/speechmatics.ts';
import {
  anotarTrabalho,
  apagarTrabalho,
  lerTrabalho,
  reservarTrabalho,
  type Trabalho,
} from '../../engine/transcricao/trabalho_pendente.ts';
import {
  chaveRecusada,
  envioIncerto,
  envioRecusado,
  jaEmAndamento,
  servicoSemConexao,
} from './falhas_da_transcricao.ts';

export type Envio = {
  bytes: Uint8Array<ArrayBuffer>;
  idioma: string;
  arquivoDoTrabalho: string;
  jaHaPalavras: () => boolean;
};

// Devolve o número do trabalho de uma marca, sem rede. Sem número, não há o que consultar.
export function lerNumeroDoTrabalho(marca: Trabalho, arquivoDoTrabalho: string): string {
  if (marca.estado === 'enviado') return marca.trabalho;
  if (marca.estado === 'enviando' && processoVive(marca.pid)) throw jaEmAndamento(arquivoDoTrabalho);
  throw envioIncerto(arquivoDoTrabalho);
}

export function lerMarcaExistente(arquivoDoTrabalho: string): string | undefined {
  const marca = lerTrabalho(arquivoDoTrabalho);
  return marca && lerNumeroDoTrabalho(marca, arquivoDoTrabalho);
}

// Devolve o número do trabalho a consultar, ou undefined quando outra chamada já o concluiu.
export async function enviarAudio(acesso: Acesso, envio: Envio): Promise<string | undefined> {
  const { bytes, idioma, arquivoDoTrabalho, jaHaPalavras } = envio;
  if (!reservarTrabalho(arquivoDoTrabalho)) return lerMarcaExistente(arquivoDoTrabalho);
  // Outro processo pode ter guardado as palavras e apagado a marca antes desta reserva.
  if (jaHaPalavras()) {
    apagarTrabalho(arquivoDoTrabalho);
    return undefined;
  }
  const resposta = await criarTrabalho(acesso, bytes, idioma);
  if (resposta.tipo === 'criado') {
    anotarTrabalho(arquivoDoTrabalho, { estado: 'enviado', pid: process.pid, trabalho: resposta.trabalho });
    return resposta.trabalho;
  }
  if (resposta.tipo === 'incerto') {
    anotarTrabalho(arquivoDoTrabalho, { estado: 'incerto', pid: process.pid });
    throw envioIncerto(arquivoDoTrabalho);
  }
  apagarTrabalho(arquivoDoTrabalho);
  if (resposta.tipo === 'sem_conexao') throw servicoSemConexao();
  if (resposta.http === 401 || resposta.http === 403) throw chaveRecusada();
  throw envioRecusado(resposta.http);
}
