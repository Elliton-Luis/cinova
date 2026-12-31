// Só a rede da Speechmatics. Nenhuma resposta leva a chave nem o corpo de um erro para fora.
export type Acesso = { enderecoBase: string; chave: string };

export type Envio =
  | { tipo: 'criado'; trabalho: string }
  | { tipo: 'recusado'; http: number }
  | { tipo: 'sem_conexao' }
  | { tipo: 'incerto' };

export type Consulta =
  | { tipo: 'corpo'; corpo: unknown }
  | { tipo: 'chave_recusada' }
  | { tipo: 'perdido' }
  | { tipo: 'falha'; http: number | undefined };

const PRAZO_DA_CONSULTA_MS = 60_000;
const NUMERO_DE_TRABALHO = /^[\w-]+$/;

// Nunca segue redirecionamento: a chave iria para outro endereço.
function pedir(acesso: Acesso, rota: string, opcoes: RequestInit = {}): Promise<Response> {
  return fetch(`${acesso.enderecoBase}${rota}`, {
    ...opcoes,
    redirect: 'manual',
    headers: { Authorization: `Bearer ${acesso.chave}` },
  });
}

// Só um erro ao abrir a conexão garante que o serviço não recebeu o áudio.
function naoAbriuConexao(erro: unknown): boolean {
  type Causa = { code?: string; syscall?: string; errors?: Causa[] };
  const causa = (erro as { cause?: Causa }).cause;
  const falhas = causa?.errors ?? (causa ? [causa] : []);
  return falhas.length > 0 && falhas.every((f) =>
    f.syscall === 'connect' || f.syscall === 'getaddrinfo' || f.code === 'UND_ERR_CONNECT_TIMEOUT');
}

function montarFormulario(audio: Uint8Array<ArrayBuffer>, idioma: string): FormData {
  const formulario = new FormData();
  // O nome é fixo: nome, pasta e título do usuário não saem do PC.
  formulario.append('data_file', new Blob([audio], { type: 'audio/ogg' }), 'som.ogg');
  formulario.append('config', JSON.stringify({
    type: 'transcription',
    transcription_config: { language: idioma, model: 'enhanced', diarization: 'speaker' },
    audio_events_config: { types: ['laughter'] },
  }));
  return formulario;
}

export async function criarTrabalho(acesso: Acesso, audio: Uint8Array<ArrayBuffer>, idioma: string): Promise<Envio> {
  let resposta: Response;
  try {
    resposta = await pedir(acesso, '/jobs', { method: 'POST', body: montarFormulario(audio, idioma) });
  } catch (erro) {
    return { tipo: naoAbriuConexao(erro) ? 'sem_conexao' : 'incerto' };
  }
  if (resposta.status >= 400 && resposta.status < 500) return { tipo: 'recusado', http: resposta.status };
  if (resposta.status !== 201) return { tipo: 'incerto' };
  try {
    const { id } = (await resposta.json()) as { id?: unknown };
    if (typeof id === 'string' && NUMERO_DE_TRABALHO.test(id)) return { tipo: 'criado', trabalho: id };
  } catch {
    // Um 201 ilegível é um envio incerto: o trabalho pode existir.
  }
  return { tipo: 'incerto' };
}

async function consultar(acesso: Acesso, rota: string): Promise<Consulta> {
  let http: number | undefined;
  try {
    const resposta = await pedir(acesso, rota, { signal: AbortSignal.timeout(PRAZO_DA_CONSULTA_MS) });
    http = resposta.status;
    if (http === 401 || http === 403) return { tipo: 'chave_recusada' };
    if (http === 404) return { tipo: 'perdido' };
    if (http !== 200) return { tipo: 'falha', http };
    return { tipo: 'corpo', corpo: await resposta.json() };
  } catch {
    return { tipo: 'falha', http };
  }
}

export const consultarEstado = (acesso: Acesso, trabalho: string) =>
  consultar(acesso, `/jobs/${encodeURIComponent(trabalho)}`);

export const baixarTranscricao = (acesso: Acesso, trabalho: string) =>
  consultar(acesso, `/jobs/${encodeURIComponent(trabalho)}/transcript?format=json-v2`);

export async function apagarNoServico(acesso: Acesso, trabalho: string): Promise<boolean> {
  try {
    const resposta = await pedir(acesso, `/jobs/${encodeURIComponent(trabalho)}`, {
      method: 'DELETE',
      signal: AbortSignal.timeout(PRAZO_DA_CONSULTA_MS),
    });
    return resposta.ok;
  } catch {
    return false;
  }
}
