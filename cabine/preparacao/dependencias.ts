// Itens que ficam dentro do repositório: o preparo instala o que falta, exceto com --verificar.
import { spawnSync } from 'node:child_process';
import { existsSync, lstatSync, rmSync } from 'node:fs';
import path from 'node:path';
import { ambienteDoPython, localizarPython } from '../../engine/ambiente/python.ts';
import { escolherCodificadorDoFinal, escolherGl } from '../../engine/ambiente/video.ts';
import { RAIZ } from '../../engine/caminhos.ts';
import { EH_ARCH } from './comandos_do_sistema.ts';
import { relatar } from './relatorio.ts';
import {
  COMANDO_INSTALAR_PYTHON,
  COMANDO_INSTALAR_PYTHON_ACEITO,
  ambienteDoPythonDoSistema,
  INTERVALO_PYTHON,
  lerVersaoDoPython,
  pythonNoIntervalo,
  type PythonDoSistema,
} from './sistema.ts';

const PEDIR_PREPARO = 'Rode "npm run preparar".';

function executar(executavel: string, args: string[]): boolean {
  return spawnSync(executavel, args, { cwd: RAIZ, env: ambienteDoPythonDoSistema(), stdio: 'inherit' }).status === 0;
}

export function prepararPacotesNode(somenteVerificar: boolean): boolean {
  // O npm grava este arquivo no fim: a pasta sozinha pode ser de uma instalação interrompida.
  const marcador = path.join(RAIZ, 'node_modules', '.package-lock.json');
  if (!existsSync(marcador) && !somenteVerificar) {
    const npm = process.env.npm_execpath;
    if (npm) executar(process.execPath, [npm, 'ci']);
  }
  const pronto = existsSync(marcador);
  relatar(pronto ? 'OK' : 'FALTA', pronto ? 'pacotes Node (node_modules)' : `pacotes Node ausentes. ${PEDIR_PREPARO}`);
  return pronto;
}

function criarVenv(python: PythonDoSistema, refazer: boolean): void {
  const pasta = path.join(RAIZ, '.venv');
  const jaExistia = existsSync(pasta);
  const limpar = refazer ? ['--clear'] : [];
  const criou = executar(python.executavel, [...python.argumentos, '-m', 'venv', ...limpar, pasta]);
  // Sem python3-venv sobra uma pasta sem pip, que pareceria pronta na próxima execução.
  if (!criou && (refazer || !jaExistia)) rmSync(pasta, { recursive: true, force: true });
}

function lerVersaoDoVenv(): string | null {
  const python = localizarPython('principal');
  return python ? lerVersaoDoPython(python) : null;
}

// `venv --clear` segue link e junção e apagaria o conteúdo do destino.
function venvEhLink(): boolean {
  return lstatSync(path.join(RAIZ, '.venv'), { throwIfNoEntry: false })?.isSymbolicLink() ?? false;
}

export function prepararVenv(python: PythonDoSistema | null, somenteVerificar: boolean): string | null {
  if (python && !somenteVerificar) {
    const anterior = lerVersaoDoVenv();
    const foraDoIntervalo = anterior !== null && !pythonNoIntervalo(anterior);
    const refazer = foraDoIntervalo && !venvEhLink();
    if (!localizarPython('principal') || refazer) criarVenv(python, refazer);
  }
  const doVenv = localizarPython('principal');
  if (!doVenv) {
    // No Arch, sem Python que sirva, a linha acima já diz o que instalar; o pacote `python` não resolveria.
    const semComando = somenteVerificar || (EH_ARCH && !python);
    const orientacao = semComando ? PEDIR_PREPARO : `Instale com: ${COMANDO_INSTALAR_PYTHON}`;
    relatar('FALTA', `ambiente .venv ausente. ${orientacao}`);
    return null;
  }
  const versao = lerVersaoDoPython(doVenv);
  if (!versao) {
    relatar('FALTA', `.venv quebrado. Apague a pasta .venv. ${PEDIR_PREPARO}`);
    return null;
  }
  if (!pythonNoIntervalo(versao) && venvEhLink()) {
    relatar('FALTA', `.venv é um link com Python ${versao}, fora do ${INTERVALO_PYTHON}. Remova o link. ${PEDIR_PREPARO}`);
    return null;
  }
  if (!pythonNoIntervalo(versao)) {
    const orientacao = python ? PEDIR_PREPARO : `Instale com: ${COMANDO_INSTALAR_PYTHON_ACEITO}`;
    relatar('FALTA', `.venv com Python ${versao}, fora do ${INTERVALO_PYTHON}. ${orientacao}`);
    return null;
  }
  relatar('OK', `.venv com Python ${versao}`);
  return doVenv;
}

function requisitosInstalados(python: string): boolean {
  const codigo = [
    'import sys',
    'from importlib.metadata import version',
    'linhas = [l.strip() for l in open(sys.argv[1], encoding="utf-8")]',
    'pares = [l.split("==") for l in linhas if "==" in l and not l.startswith("#")]',
    'sys.exit(any(version(nome) != esperada for nome, esperada in pares))',
  ].join('\n');
  const r = spawnSync(python, ['-c', codigo, path.join(RAIZ, 'requirements.txt')], { stdio: 'ignore', env: ambienteDoPython() });
  return r.status === 0;
}

export function prepararRequisitos(python: string, somenteVerificar: boolean): void {
  if (!requisitosInstalados(python) && !somenteVerificar) {
    executar(python, ['-m', 'pip', 'install', '-r', path.join(RAIZ, 'requirements.txt')]);
  }
  if (requisitosInstalados(python)) return relatar('OK', 'pacotes Python (requirements.txt)');
  relatar('FALTA', `pacotes Python de requirements.txt. ${PEDIR_PREPARO}`);
}

export async function mostrarVideo(): Promise<void> {
  try {
    const gl = escolherGl();
    const codificador = await escolherCodificadorDoFinal();
    const grafico = gl === 'swangle' || gl === 'swiftshader' ? 'sem GPU' : 'com GPU';
    const semPlacaPedida = process.env.HS_CODIFICADOR === 'gpu' && codificador === 'libx264';
    const etapas = `segmentos e prévia: libx264; vídeo final: ${codificador}`;
    relatar(semPlacaPedida ? 'AVISO' : 'OK', `render ${grafico} (gl=${gl}); ${etapas}`);
  } catch (e) {
    relatar('FALTA', (e as Error).message);
  }
}

export function conferirAlinhamentoFino(): void {
  const temVenvIa = localizarPython('ia')?.includes('.venv_ia');
  if (temVenvIa) return relatar('OK', 'alinhamento fino (.venv_ia)');
  relatar('AVISO', 'alinhamento fino (.venv_ia) ausente. É opcional: veja o README.');
}
