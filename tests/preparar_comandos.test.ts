// T60 comp. 1 a 4: os comandos de cada sistema, pelas funções puras, iguais em qualquer máquina.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { orientarSobreBibliotecas } from '../cabine/preparacao/chrome.ts';
import { comandosDoSistema } from '../cabine/preparacao/comandos_do_sistema.ts';

test('T60 comp. 1: no Arch o FFmpeg e o Python vem do pacman', () => {
  const comandos = comandosDoSistema('linux', true);

  assert.equal(comandos.ffmpeg, 'sudo pacman -S --needed ffmpeg');
  assert.equal(comandos.python, 'sudo pacman -S --needed python');
});

test('T60 comp. 1: no Linux que nao e Arch continua o apt', () => {
  const comandos = comandosDoSistema('linux', false);

  assert.equal(comandos.ffmpeg, 'sudo apt install ffmpeg');
  assert.equal(comandos.python, 'sudo apt install python3 python3-venv');
  assert.equal(comandos.pythonAceito, 'sudo apt install python3.12 python3.12-venv');
});

test('T60 comp. 1: no Windows nada muda, com ou sem o sinal de Arch', () => {
  const comandos = comandosDoSistema('win32', false);

  assert.equal(comandos.ffmpeg, 'winget install Gyan.FFmpeg');
  assert.equal(comandos.python, 'winget install Python.Python.3.12');
  assert.equal(comandos.pythonAceito, 'winget install Python.Python.3.12');
  assert.deepEqual(comandosDoSistema('win32', true), comandos);
});

test('T60 comp. 2: no Arch o Python fora do intervalo se resolve com o uv', () => {
  const { pythonAceito } = comandosDoSistema('linux', true);

  const passos = ['sudo pacman -S --needed uv', 'uv python install 3.14', 'uv python update-shell'];
  assert.deepEqual(passos.filter((passo) => !pythonAceito.includes(passo)), [], pythonAceito);
});

test('T60 comp. 4: a instrucao da fonte no Arch inclui ttf-dejavu', () => {
  assert.match(comandosDoSistema('linux', true).fonte, /ttf-dejavu/);
});

const DO_NSS = ['libnss3.so', 'libnssutil3.so', 'libnspr4.so'];

test('T60 comp. 3: as bibliotecas do NSS pedem o pacote de cada sistema', () => {
  assert.ok(orientarSobreBibliotecas(DO_NSS, true).includes('sudo pacman -S --needed nss'));
  assert.ok(orientarSobreBibliotecas(DO_NSS, false).includes('sudo apt install libnss3'));
});

test('T60 comp. 3: outra biblioteca mostra o nome e so no Arch o pacman -F', () => {
  const noArch = orientarSobreBibliotecas(['libgbm.so.1'], true);
  const foraDoArch = orientarSobreBibliotecas(['libgbm.so.1'], false);

  assert.ok(noArch.includes('pacman -F libgbm.so.1'), noArch);
  assert.ok(foraDoArch.includes('libgbm.so.1') && !foraDoArch.includes('pacman'), foraDoArch);
  assert.equal(noArch.includes('nss'), false, noArch);
});
