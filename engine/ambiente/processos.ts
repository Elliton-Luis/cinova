import { spawn, type ChildProcess } from 'node:child_process';

export type OpcoesProcesso = { cwd?: string; env?: NodeJS.ProcessEnv; tempoMaximoMs?: number; aoReceberSaida?: (parte: Buffer) => void; sinal?: AbortSignal };

export type ResultadoProcesso = { codigo: number | null; saida: string; erro: string };

const NO_WINDOWS = process.platform === 'win32';

// No Windows o executável pode ser um lançador (o `ffmpeg` do Chocolatey é um). Matar só ele deixa o
// programa verdadeiro vivo, com os pipes abertos, e o `close` não chega: encerre a árvore inteira.
function encerrarArvore(processo: ChildProcess): boolean {
  if (processo.pid === undefined || processo.exitCode !== null || processo.signalCode !== null) return false;
  const matador = spawn('taskkill', ['/PID', String(processo.pid), '/T', '/F'], { shell: false, stdio: 'ignore' });
  matador.on('error', () => processo.kill('SIGKILL'));
  matador.on('close', (codigo) => { if (codigo !== 0) processo.kill('SIGKILL'); });
  return true;
}

// Liga o `sinal` e o `tempoMaximoMs` à árvore; fora do Windows o próprio `spawn` cuida disso.
// Devolve se a árvore foi encerrada: o código de saída é `null`, como em um processo morto por sinal.
function vigiarArvore(processo: ChildProcess, { sinal, tempoMaximoMs }: OpcoesProcesso): () => boolean {
  let encerrado = false;
  if (!NO_WINDOWS) return () => encerrado;
  const encerrar = () => { encerrado = encerrarArvore(processo) || encerrado; };
  const relogio = tempoMaximoMs ? setTimeout(encerrar, tempoMaximoMs) : undefined;
  sinal?.addEventListener('abort', encerrar, { once: true });
  if (sinal?.aborted) encerrar();
  processo.on('close', () => {
    clearTimeout(relogio);
    sinal?.removeEventListener('abort', encerrar);
  });
  return () => encerrado;
}

// Roda um executável sem shell e sem travar o laço de eventos; quem chama decide o que fazer com o código de saída.
export function executarProcesso(
  comando: string,
  args: string[],
  opcoes: OpcoesProcesso = {},
): Promise<ResultadoProcesso> {
  return new Promise((resolver, rejeitar) => {
    const processo = spawn(comando, args, {
      cwd: opcoes.cwd,
      env: opcoes.env,
      timeout: NO_WINDOWS ? undefined : opcoes.tempoMaximoMs,
      signal: NO_WINDOWS ? undefined : opcoes.sinal,
      killSignal: opcoes.sinal ? 'SIGKILL' : undefined,
      shell: false,
      stdio: ['ignore', 'pipe', 'pipe'],
    });
    const foiEncerrado = vigiarArvore(processo, opcoes);
    const saida: Buffer[] = [];
    const erro: Buffer[] = [];
    processo.stdout.on('data', (parte: Buffer) => {
      saida.push(parte);
      opcoes.aoReceberSaida?.(parte);
    });
    processo.stderr.on('data', (parte: Buffer) => erro.push(parte));
    processo.on('error', (falha: NodeJS.ErrnoException) => {
      // Encerrado a pedido: o `close` responde, quando o programa já soltou os arquivos.
      if (falha.name === 'AbortError') return;
      rejeitar(falha.code === 'ENOENT' ? new Error(`${comando} não encontrado. Rode "npm run preparar".`) : falha);
    });
    processo.on('close', (codigo) => {
      resolver({ codigo: foiEncerrado() ? null : codigo, saida: Buffer.concat(saida).toString('utf-8'), erro: Buffer.concat(erro).toString('utf-8') });
    });
  });
}
