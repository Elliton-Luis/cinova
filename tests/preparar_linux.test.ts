// T60 comp. 3 e 6: o Chrome é conferido de verdade no Linux, e o preparo nunca usa sudo.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';
import { criarPythonsFalsos } from './python_falso.ts';
import { NO_ARCH, NO_WINDOWS } from './sistema_de_teste.ts';

const SO_LINUX = { skip: NO_WINDOWS && 'só no Linux: o Windows não executa o Chrome de mentira em sh nem tem ldd' };
const SO_WINDOWS = { skip: !NO_WINDOWS && 'só no Windows: confere que lá o item não mudou' };
const INSTALAR_NSS = NO_ARCH ? 'sudo pacman -S --needed nss' : 'sudo apt install libnss3';

function criarCopia(t: TestContext) {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  mkdirSync(path.join(copia.raiz, 'node_modules'));
  writeFileSync(path.join(copia.raiz, 'node_modules/.package-lock.json'), '{}');
  return copia.raiz;
}

function escreverPrograma(arquivo: string, comandos: string): string {
  mkdirSync(path.dirname(arquivo), { recursive: true });
  writeFileSync(arquivo, `#!/bin/sh\n${comandos}\n`);
  chmodSync(arquivo, 0o755);
  return arquivo;
}

function verificar(raiz: string, chrome?: string, pastaNaFrenteDoPath?: string) {
  const env = ambienteDoFilho({ HS_CODIFICADOR: 'cpu', npm_config_offline: 'true', PIP_NO_INDEX: '1' });
  delete env.HS_CHROME;
  if (chrome) env.HS_CHROME = chrome;
  if (pastaNaFrenteDoPath) env.PATH = `${pastaNaFrenteDoPath}${path.delimiter}${env.PATH}`;
  const inicio = Date.now();
  const r = spawnSync(process.execPath, ['cabine/preparar.ts', '--verificar'],
    { cwd: raiz, encoding: 'utf-8', env, timeout: 90_000 });
  const saida = `${r.stdout}${r.stderr}`;
  const doChrome = saida.split(/\r?\n/).filter((l) => /^\[\w+\].*chrome/i.test(l));
  return { saida, doChrome, segundos: (Date.now() - inicio) / 1000 };
}

const marcas = (linhas: string[]) => linhas.map((l) => l.slice(0, l.indexOf(']') + 1));

/** Chrome que não abre, com um `ldd` de mentira que aponta as bibliotecas ausentes. */
function verificarSemBibliotecas(t: TestContext, ausentes: string[]) {
  const raiz = criarCopia(t);
  const programas = path.join(raiz, 'programas');
  const linhas = ausentes.map((nome) => `printf '\\t${nome} => not found\\n'`).join('\n');
  escreverPrograma(path.join(programas, 'ldd'), `${linhas}\nprintf '\\tlibc.so.6 => /usr/lib/libc.so.6 (0x1)\\n'`);
  const chrome = escreverPrograma(path.join(programas, 'chrome'),
    `echo 'error while loading shared libraries: ${ausentes[0]}' >&2\nexit 127`);
  return verificar(raiz, chrome, programas);
}

test('T60 comp. 3: Chrome que abre com --version sai OK', SO_LINUX, (t) => {
  const raiz = criarCopia(t);
  const pedidos = path.join(raiz, 'pedidos.txt');
  const chrome = escreverPrograma(path.join(raiz, 'chrome'), `echo "$@" >> '${pedidos}'\necho 'Chrome 1'`);

  const r = verificar(raiz, chrome);

  assert.deepEqual(marcas(r.doChrome), ['[OK]'], r.saida);
  assert.ok(existsSync(pedidos), 'o preparo não executou o Chrome');
  assert.match(readFileSync(pedidos, 'utf-8'), /--version/);
});

test('T60 comp. 3: sem libnss3 e companhia, FALTA com os nomes e o comando do sistema', SO_LINUX, (t) => {
  const ausentes = ['libnss3.so', 'libnssutil3.so', 'libnspr4.so'];

  const r = verificarSemBibliotecas(t, ausentes);

  assert.ok(marcas(r.doChrome).includes('[FALTA]'), r.saida);
  assert.deepEqual(ausentes.filter((nome) => !r.saida.includes(nome)), [], r.saida);
  assert.ok(r.saida.includes(INSTALAR_NSS), r.saida);
});

test('T60 comp. 3: outra biblioteca ausente mostra o nome e, no Arch, pacman -F', SO_LINUX, (t) => {
  const r = verificarSemBibliotecas(t, ['libasound.so.2', 'libgbm.so.1']);

  assert.ok(marcas(r.doChrome).includes('[FALTA]'), r.saida);
  assert.ok(r.saida.includes('libasound.so.2') && r.saida.includes('libgbm.so.1'), r.saida);
  assert.equal(r.saida.includes('pacman -F libasound.so.2'), NO_ARCH, r.saida);
  assert.equal(r.saida.includes(INSTALAR_NSS), false, r.saida);
});

test('T60 comp. 3: Chrome que nao responde para no prazo de 20 s e sai FALTA', SO_LINUX, (t) => {
  const raiz = criarCopia(t);
  const chrome = escreverPrograma(path.join(raiz, 'chrome'), 'exec sleep 80');

  const r = verificar(raiz, chrome);

  assert.ok(marcas(r.doChrome).includes('[FALTA]'), r.saida);
  assert.ok(r.segundos >= 19 && r.segundos < 50, `levou ${r.segundos} s`);
});

const PASTA_DO_CHROME = 'node_modules/.remotion/chrome-headless-shell/999.0.0.0';

test('T60 comp. 3: sem HS_CHROME, acha o binario do Linux em qualquer pasta de versao', SO_LINUX, (t) => {
  const raiz = criarCopia(t);
  escreverPrograma(path.join(raiz, PASTA_DO_CHROME,
    'linux64/chrome-headless-shell-linux64/chrome-headless-shell'), "echo 'Chrome 1'");

  const r = verificar(raiz);

  assert.deepEqual(marcas(r.doChrome), ['[OK]'], r.saida);
});

test('T60 comp. 3: pasta so com o Chrome do Windows sai FALTA no Linux', SO_LINUX, (t) => {
  const raiz = criarCopia(t);
  escreverPrograma(path.join(raiz, PASTA_DO_CHROME,
    'win64/chrome-headless-shell-win64/chrome-headless-shell.exe'), 'exit 0');

  const r = verificar(raiz);

  assert.deepEqual(marcas(r.doChrome), ['[FALTA]'], r.saida);
});

test('T60 comp. 3: no Windows basta o arquivo do HS_CHROME existir', SO_WINDOWS, (t) => {
  const raiz = criarCopia(t);
  const chrome = path.join(raiz, 'chrome.exe');
  writeFileSync(chrome, 'x');

  const r = verificar(raiz, chrome);

  assert.deepEqual(marcas(r.doChrome), ['[OK]'], r.saida);
});

test('T60 comp. 6: o preparo completo nao executa sudo nem gerenciador de pacotes', SO_LINUX, (t) => {
  const raiz = criarCopia(t);
  const falsos = criarPythonsFalsos(['3.15']);
  t.after(falsos.apagar);
  const pedidos = path.join(raiz, 'pedidos.txt');
  for (const nome of ['sudo', 'pacman', 'apt', 'apt-get']) {
    escreverPrograma(path.join(falsos.programas, nome), `echo ${nome} "$@" >> '${pedidos}'`);
  }

  const r = spawnSync(process.execPath, ['cabine/preparar.ts'], {
    cwd: raiz,
    encoding: 'utf-8',
    env: ambienteDoFilho({ ...falsos.env, HS_CODIFICADOR: 'cpu', npm_config_offline: 'true' }, falsos.programas),
    timeout: 60_000,
  });

  assert.match(r.stdout, /\[FALTA\]/, `${r.stdout}${r.stderr}`);
  assert.equal(existsSync(pedidos), false, existsSync(pedidos) ? readFileSync(pedidos, 'utf-8') : '');
});
