// T60 comp. 5, 7 e 8: voz local, trabalho do CachyOS na CI e o guia do outro computador.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { test, type TestContext } from 'node:test';
import { ambienteDoFilho, copiarRepositorio } from './copia_do_repositorio.ts';

const RAIZ = path.resolve(import.meta.dirname, '..');
const MODELOS = ['kokoro-v1.0.onnx', 'voices-v1.0.bin'];
const ler = (arquivo: string) => readFileSync(path.join(RAIZ, arquivo), 'utf-8').replace(/\r\n/g, '\n');

// Sem `$` nem `nome=valor`, a linha vale igual no bash e no fish.
function assertComandosParaBashEFish(linhas: string[]): void {
  const comandos = linhas.filter((l) => l.includes('curl '));
  assert.deepEqual(MODELOS.filter((m) => !comandos.some((c) => c.includes(`assets/modelos_tts/${m}`))), []);
  assert.deepEqual(comandos.filter((c) => c.includes('$') || !c.includes('https://')), []);
  assert.deepEqual(linhas.filter((l) => /^\s*base=/.test(l)), []);
}

function verificar(t: TestContext, modelos: string[]) {
  const copia = copiarRepositorio({ comDependencias: false });
  t.after(copia.apagar);
  mkdirSync(path.join(copia.raiz, 'assets/modelos_tts'), { recursive: true });
  for (const nome of modelos) writeFileSync(path.join(copia.raiz, 'assets/modelos_tts', nome), 'x');
  const r = spawnSync(process.execPath, ['cabine/preparar.ts', '--verificar'], {
    cwd: copia.raiz,
    encoding: 'utf-8',
    env: ambienteDoFilho({ HS_CODIFICADOR: 'cpu', npm_config_offline: 'true', PIP_NO_INDEX: '1' }),
    timeout: 60_000,
  });
  const saida = `${r.stdout}${r.stderr}`;
  return { saida, linhas: saida.split(/\r?\n/) };
}

test('T60 comp. 5: sem os modelos da voz local, AVISO com os comandos curl', (t) => {
  const r = verificar(t, []);

  assert.ok(r.linhas.some((l) => l.startsWith('[AVISO]') && /kokoro|voz local/i.test(l)), r.saida);
  assert.equal(r.linhas.some((l) => l.startsWith('[FALTA]') && /kokoro|voz local/i.test(l)), false, r.saida);
  assertComandosParaBashEFish(r.linhas);
});

test('T60 comp. 5: com os modelos da voz local, nenhum comando curl', (t) => {
  const r = verificar(t, MODELOS);

  assert.equal(r.saida.includes('curl '), false, r.saida);
});

test('T60 comp. 5: o guia do agente usa a mesma forma de comando', () => {
  assertComandosParaBashEFish(ler('docs/guia_agente.md').split('\n'));
});

function lerTrabalhoDoCachyos(): string {
  const trabalhos = ler('.github/workflows/ci.yml').split(/^jobs:$/m)[1].split(/^(?=  [\w-]+:$)/m);
  const achado = trabalhos.find((t) => t.includes('cachyos/cachyos'));
  assert.ok(achado, 'a CI não tem trabalho no contêiner cachyos/cachyos');
  return achado;
}

test('T60 comp. 7: a CI instala os pacotes no CachyOS antes do checkout e roda as 6 partes', () => {
  const trabalho = lerTrabalhoDoCachyos();

  const pacotes = trabalho.indexOf(
    'pacman -Syu --noconfirm --needed nodejs npm git ffmpeg python nss ttf-dejavu uv');
  assert.ok(pacotes >= 0 && pacotes < trabalho.indexOf('actions/checkout'), trabalho);
  const exigidos = ['parte: [1, 2, 3, 4, 5, 6]', 'options: --shm-size=2g', 'useradd', 'npm run preparar', 'typecheck',
    '--test-shard=${{ matrix.parte }}/6', 'unittest discover', 'matrix.parte == 1'];
  assert.deepEqual(exigidos.filter((trecho) => !trabalho.includes(trecho)), []);
});

test('T60 comp. 8: o guia do outro computador existe, com link no README', () => {
  assert.match(ler('README.md'), /\]\((\.\/)?docs\/outro_computador\.md\)/);
  assert.ok(existsSync(path.join(RAIZ, 'docs/outro_computador.md')));
});

test('T60 comp. 8: o guia diz o que copiar, o que nao copiar e o que refazer', () => {
  const guia = ler('docs/outro_computador.md');
  const exigidos = ['git clone', 'node_modules/', '.venv/', '.venv_ia/', '.env', 'material/', 'input/',
    'lives/', 'marcas/', 'canal/', 'projetos/', 'output/', 'assets/imagens/', 'assets/musicas/',
    'assets/biblioteca/', 'assets/vozes/', 'assets/modelos_tts/', 'npm run preparar -- --verificar'];

  assert.deepEqual(exigidos.filter((trecho) => !guia.includes(trecho)), []);
});
