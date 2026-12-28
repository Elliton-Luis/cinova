// Trava por arquivo entre processos e troca de arquivo por renomeação. Tudo síncrono.
import { closeSync, mkdirSync, openSync, renameSync, rmSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

const ESPERA_MAXIMA_MS = 30_000;
// Quem segura a trava só lê e grava um arquivo pequeno: mais velha que isto, o dono morreu.
const TRAVA_VELHA_MS = 10_000;
const PAUSA_MS = 20;
const TENTATIVAS = 50;
// No Windows, outro processo com o arquivo aberto gera um destes erros por um instante.
const PASSAGEIROS = new Set(['EPERM', 'EACCES', 'EBUSY']);

const pausar = (): void => void Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, PAUSA_MS);
const codigoDe = (erro: unknown): string => (erro as NodeJS.ErrnoException).code ?? '';

export function repetirSeOcupado<T>(acao: () => T): T {
  for (let tentativa = 1; ; tentativa++) {
    try {
      return acao();
    } catch (erro) {
      if (!PASSAGEIROS.has(codigoDe(erro)) || tentativa >= TENTATIVAS) throw erro;
      pausar();
    }
  }
}

export function trocarPorRenomeacao(destino: string, conteudo: string): void {
  const novo = `${destino}.${process.pid}.tmp`;
  try {
    writeFileSync(novo, conteudo, 'utf-8');
    repetirSeOcupado(() => renameSync(novo, destino));
  } finally {
    rmSync(novo, { force: true });
  }
}

function criarSeLivre(trava: string): boolean {
  try {
    closeSync(openSync(trava, 'wx'));
    return true;
  } catch (erro) {
    if (codigoDe(erro) === 'EEXIST' || PASSAGEIROS.has(codigoDe(erro))) return false;
    throw erro;
  }
}

function estaVelha(trava: string): boolean {
  const estado = statSync(trava, { throwIfNoEntry: false });
  return Boolean(estado) && Date.now() - estado!.mtimeMs > TRAVA_VELHA_MS;
}

const apagar = (arquivo: string): void => repetirSeOcupado(() => rmSync(arquivo, { force: true }));

// Um só remove por vez: sem isto, quem chegou depois apagaria a trava nova de outro.
function removerTravaVelha(trava: string): void {
  if (!estaVelha(trava)) return;
  const remocao = `${trava}.remocao`;
  if (!criarSeLivre(remocao)) {
    if (estaVelha(remocao)) apagar(remocao);
    return;
  }
  try {
    if (estaVelha(trava)) apagar(trava);
  } finally {
    apagar(remocao);
  }
}

/** Roda `acao` sozinho: quem pede a trava do mesmo arquivo espera. */
export function comTrava<T>(arquivo: string, acao: () => T): T {
  const trava = `${arquivo}.trava`;
  const limite = Date.now() + ESPERA_MAXIMA_MS;
  mkdirSync(path.dirname(arquivo), { recursive: true });
  while (!criarSeLivre(trava)) {
    removerTravaVelha(trava);
    if (Date.now() > limite) throw new Error(`Outra gravação segura "${trava}". Espere ela terminar e tente de novo.`);
    pausar();
  }
  try {
    return acao();
  } finally {
    apagar(trava);
  }
}
