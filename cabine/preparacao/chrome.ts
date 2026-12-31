// Chrome do Remotion. No Linux, a pasta existir não basta: faltam bibliotecas do sistema.
import { spawnSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../../engine/caminhos.ts';
import { comandosDoSistema, EH_ARCH } from './comandos_do_sistema.ts';
import { relatar } from './relatorio.ts';

const PEDIR_PREPARO = 'Rode "npm run preparar".';
const PRAZO_DO_CHROME_MS = 20_000;
const BIBLIOTECAS_DO_NSS = ['libnss3.so', 'libnssutil3.so', 'libnspr4.so'];
const PASTA_DO_CHROME = path.join(RAIZ, 'node_modules', '.remotion', 'chrome-headless-shell');

// Lê a saída do `ldd` e o erro que o carregador do Linux escreve ao abrir um programa.
export function lerBibliotecasQueFaltam(saida: string): string[] {
  const doLdd = [...saida.matchAll(/^\s*(\S+) => not found/gm)].map((achado) => achado[1]!);
  const doCarregador = [...saida.matchAll(/loading shared libraries: ([^:\s]+):/g)].map((achado) => achado[1]!);
  return [...new Set([...doLdd, ...doCarregador])];
}

export function orientarSobreBibliotecas(faltam: string[], ehArch: boolean): string {
  const ehDoNss = (nome: string) => BIBLIOTECAS_DO_NSS.some((base) => nome.startsWith(base));
  const outras = faltam.filter((nome) => !ehDoNss(nome));
  const partes = [`Faltam: ${faltam.join(', ')}.`];
  if (outras.length < faltam.length) {
    partes.push(`Instale com: ${comandosDoSistema('linux', ehArch).bibliotecasDoChrome}`);
  }
  if (outras.length && ehArch) {
    partes.push(`Ache o pacote com: ${outras.map((nome) => `pacman -F ${nome}`).join(' ; ')}`);
  } else if (outras.length) {
    partes.push(`Instale o pacote que traz: ${outras.join(', ')}.`);
  }
  // O ponto e vírgula separa as instruções sem entrar no comando que a pessoa copia.
  return partes.join(' ; ');
}

// Devolve null se o programa abre; se não, o motivo e a correção.
export function testarChrome(binario: string, ehArch: boolean, prazoMs = PRAZO_DO_CHROME_MS): string | null {
  const r = spawnSync(binario, ['--version'], {
    encoding: 'utf-8',
    timeout: prazoMs,
    killSignal: 'SIGKILL',
    stdio: ['ignore', 'ignore', 'pipe'],
  });
  if (r.status === 0) return null;
  const ldd = spawnSync('ldd', [binario], { encoding: 'utf-8', timeout: prazoMs });
  const faltam = lerBibliotecasQueFaltam(`${ldd.stdout ?? ''}\n${r.stderr ?? ''}`);
  if (faltam.length) return orientarSobreBibliotecas(faltam, ehArch);
  const codigo = (r.error as NodeJS.ErrnoException | undefined)?.code;
  if (codigo === 'ETIMEDOUT') return `Ele não respondeu em ${prazoMs / 1000} s.`;
  return `O teste com --version falhou (${codigo ?? `código ${r.status ?? r.signal}`}).`;
}

// A pasta da versão muda com o Remotion.
function procurarBinarioDoLinux(): string | undefined {
  if (!existsSync(PASTA_DO_CHROME)) return undefined;
  const plataforma = process.arch === 'arm64' ? 'linux-arm64' : 'linux64';
  return readdirSync(PASTA_DO_CHROME)
    .flatMap((versao) => ['headless_shell', 'chrome-headless-shell'].map((nome) =>
      path.join(PASTA_DO_CHROME, versao, plataforma, `chrome-headless-shell-${plataforma}`, nome)))
    .find((binario) => existsSync(binario));
}

function chromeBaixado(): boolean {
  if (process.env.HS_CHROME) return existsSync(process.env.HS_CHROME);
  return existsSync(PASTA_DO_CHROME) && readdirSync(PASTA_DO_CHROME).length > 0;
}

function relatarChromeDoLinux(caminhoBaixado: string | undefined): void {
  const binario = process.env.HS_CHROME || caminhoBaixado || procurarBinarioDoLinux();
  if (!binario || !existsSync(binario)) return relatar('FALTA', `Chrome do Remotion ausente. ${PEDIR_PREPARO}`);
  const problema = testarChrome(binario, EH_ARCH);
  if (problema) return relatar('FALTA', `Chrome do Remotion não abre. ${problema}`);
  relatar('OK', 'Chrome do Remotion');
}

export async function prepararChrome(somenteVerificar: boolean): Promise<void> {
  let caminhoBaixado: string | undefined;
  if (!somenteVerificar) {
    try {
      const { ensureBrowser } = await import('@remotion/renderer');
      const situacao = await ensureBrowser({ browserExecutable: process.env.HS_CHROME || undefined });
      caminhoBaixado = 'path' in situacao ? situacao.path : undefined;
    } catch (e) {
      return relatar('FALTA', `Chrome do Remotion: ${(e as Error).message}`);
    }
  }
  if (process.platform === 'linux') return relatarChromeDoLinux(caminhoBaixado);
  if (chromeBaixado()) return relatar('OK', 'Chrome do Remotion');
  relatar('FALTA', `Chrome do Remotion ausente. ${PEDIR_PREPARO}`);
}
