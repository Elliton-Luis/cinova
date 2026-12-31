import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { setTimeout as esperarTempo } from 'node:timers/promises';
import { trocarPorRenomeacao } from '../../engine/midia/trava_de_arquivo.ts';
import { lerAudio, medirSomOgg, reconhecerAudioGravado, type AudioGravado } from '../../engine/transcricao/audio_gravado.ts';
import { apagarNoServico, type Acesso } from '../../engine/transcricao/speechmatics.ts';
import { VERSAO_DA_TRANSCRICAO, type Transcricao } from '../../engine/transcricao/tipos.ts';
import { apagarTrabalho } from '../../engine/transcricao/trabalho_pendente.ts';
import { enviarAudio, lerMarcaExistente } from './enviar_audio.ts';
import { esperarTranscricao, type Relogio } from './esperar_transcricao.ts';
import { chaveRecusada, faltaChave, idiomaInvalido, jaEmAndamento, recusarAudio } from './falhas_da_transcricao.ts';
import { traduzirFalhaDaLive } from './falhas_da_live.ts';
import type { Entrada, Ferramenta, Retorno } from './tipos.ts';

const DURACAO_MAXIMA_S = 4 * 3_600;
const LETRAS_DO_TEXTO = 200;
const CODIGO_DE_IDIOMA = /^[a-z]{2,3}$/;
// Um caractere fora deste intervalo faria o `fetch` citar a chave na mensagem de erro.
const FORMATO_DA_CHAVE = /^[\x21-\x7e]+$/;

export type Dependencias = Relogio & { enderecoBase: string; lerChave: () => string | undefined };

type Pedido = {
  audio: AudioGravado;
  idioma: string;
  duracao_s: number;
  arquivos: ReturnType<typeof lerAudio>;
};

const emMinutos = (segundos: number) => Math.ceil(segundos / 6) / 10;

function reconhecerSom(caminho: string): AudioGravado | undefined {
  try {
    return reconhecerAudioGravado(caminho);
  } catch (falha) {
    throw traduzirFalhaDaLive(falha);
  }
}

async function lerPedido(entrada: Entrada): Promise<Pedido> {
  const idioma = String(entrada.idioma);
  if (!CODIGO_DE_IDIOMA.test(idioma)) throw idiomaInvalido();
  const audio = reconhecerSom(String(entrada.audio));
  if (!audio) throw recusarAudio('Só vale o som que audio-extrair grava em lives/<pasta>/som/.');
  const duracao_s = await medirSomOgg(audio.caminho);
  if (duracao_s === undefined) throw recusarAudio('O arquivo não é um som Ogg sem vídeo.');
  if (duracao_s > DURACAO_MAXIMA_S) throw recusarAudio('O som tem mais de 4 horas. Extraia um trecho menor.');
  return { audio, idioma, duracao_s, arquivos: lerAudio(audio, idioma) };
}

function montarRetorno(arquivo: string, { palavras, risos, duracao_s }: Transcricao): Retorno {
  return {
    resultado: {
      palavras: arquivo,
      quantas: palavras.length,
      pessoas: new Set(palavras.map((p) => p.pessoa).filter((p) => p !== null)).size,
      risos: risos.length,
      minutos: emMinutos(duracao_s),
      texto: palavras.map((p) => p.texto).join(' ').slice(0, LETRAS_DO_TEXTO),
    },
    avisos: palavras.length ? [] : ['sem_fala'],
  };
}

function lerGuardada({ arquivos }: Pedido): Retorno | undefined {
  const arquivo = arquivos.arquivoDePalavras;
  if (!existsSync(arquivo)) return undefined;
  const retorno = montarRetorno(arquivo, JSON.parse(readFileSync(arquivo, 'utf-8')) as Transcricao);
  return { ...retorno, resultado: { ...retorno.resultado, repetido: true } };
}

function descreverSemEnvio({ audio, idioma, duracao_s, arquivos }: Pedido): Retorno {
  return {
    resultado: { minutos: emMinutos(duracao_s), ja_transcrito: false, pendente: existsSync(arquivos.arquivoDoTrabalho) },
    proximo: `npm run -s cli -- audio-transcrever --audio="${audio.caminho}" --idioma=${idioma} --enviar`,
  };
}

function lerAcesso({ enderecoBase, lerChave }: Dependencias): Acesso {
  const chave = lerChave()?.trim();
  if (!chave) throw faltaChave();
  if (!FORMATO_DA_CHAVE.test(chave)) throw chaveRecusada();
  return { enderecoBase, chave };
}

// Devolve undefined quando outra chamada concluiu o trabalho entretanto.
async function obterTrabalho(dependencias: Dependencias, pedido: Pedido) {
  const { arquivoDoTrabalho } = pedido.arquivos;
  const pendente = lerMarcaExistente(arquivoDoTrabalho);
  const acesso = lerAcesso(dependencias);
  if (pendente) return { acesso, trabalho: pendente };
  const jaHaPalavras = () => existsSync(pedido.arquivos.arquivoDePalavras);
  const envio = { bytes: pedido.arquivos.bytes, idioma: pedido.idioma, arquivoDoTrabalho, jaHaPalavras };
  mkdirSync(path.dirname(arquivoDoTrabalho), { recursive: true });
  const trabalho = await enviarAudio(acesso, envio);
  return trabalho ? { acesso, trabalho } : undefined;
}

async function concluirTrabalho(
  dependencias: Dependencias,
  pedido: Pedido,
  { acesso, trabalho }: { acesso: Acesso; trabalho: string },
): Promise<Retorno> {
  const { arquivoDePalavras, arquivoDoTrabalho } = pedido.arquivos;
  const { esperar, agora } = dependencias;
  const espera = { esperar, agora, acesso, trabalho, arquivoDoTrabalho, inicio_s: pedido.audio.inicio_s };
  const pronta = await esperarTranscricao(espera);
  const transcricao = { versao: VERSAO_DA_TRANSCRICAO, idioma: pedido.idioma, duracao_s: pedido.duracao_s, ...pronta };
  trocarPorRenomeacao(arquivoDePalavras, JSON.stringify(transcricao));
  apagarTrabalho(arquivoDoTrabalho);
  const retorno = montarRetorno(arquivoDePalavras, transcricao);
  if (await apagarNoServico(acesso, trabalho)) return retorno;
  return { ...retorno, avisos: [...(retorno.avisos ?? []), 'O trabalho não foi apagado na Speechmatics.'] };
}

async function transcrever(dependencias: Dependencias, pedido: Pedido): Promise<Retorno> {
  const obtido = await obterTrabalho(dependencias, pedido);
  if (!obtido) {
    const guardada = lerGuardada(pedido);
    if (guardada) return guardada;
    throw jaEmAndamento(pedido.arquivos.arquivoDoTrabalho);
  }
  try {
    return await concluirTrabalho(dependencias, pedido, obtido);
  } catch (falha) {
    // Outra chamada no mesmo trabalho pode ter guardado as palavras e apagado o trabalho no serviço.
    const guardada = lerGuardada(pedido);
    if (guardada) return guardada;
    throw falha;
  }
}

export function criarAudioTranscrever(dependencias: Dependencias): Ferramenta {
  return {
    nome: 'audio-transcrever',
    descricao: 'Transforma o som em palavras com tempo, pessoa e risos (Speechmatics).',
    parametros: [
      { nome: 'audio', tipo: 'arquivo', obrigatorio: true, descricao: 'O som que audio-extrair gravou.' },
      { nome: 'idioma', tipo: 'texto', padrao: 'pt', descricao: 'Código do idioma da fala.' },
      { nome: 'enviar', tipo: 'sim_nao', padrao: false, descricao: 'Autoriza o envio do som à Speechmatics.' },
    ],
    exemplo: 'npm run -s cli -- audio-transcrever --audio="lives/<pasta>/som/som.ogg" --enviar',
    gasta: true,
    executar: async (entrada) => {
      const pedido = await lerPedido(entrada);
      const guardada = lerGuardada(pedido);
      if (guardada) return guardada;
      return entrada.enviar === true ? transcrever(dependencias, pedido) : descreverSemEnvio(pedido);
    },
  };
}

export const audioTranscrever = criarAudioTranscrever({
  enderecoBase: 'https://eu1.asr.api.speechmatics.com/v2',
  lerChave: () => process.env.SPEECHMATICS_API_KEY,
  esperar: (ms) => esperarTempo(ms),
  agora: () => Date.now(),
});
