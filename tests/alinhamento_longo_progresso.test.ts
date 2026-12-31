import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho } from './copia_do_repositorio.ts';

const raiz = path.resolve(import.meta.dirname, '..');
const modulo = (arquivo: string) => JSON.stringify(pathToFileURL(path.join(raiz, arquivo)).href);

function gravarSilencio(arquivo: string, segundos: number): void {
  const bytes = segundos * 16000 * 2;
  const wav = Buffer.alloc(44 + bytes);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + bytes, 4);
  wav.write('WAVEfmt ', 8);
  [16, 0x00010001, 16000, 32000, 0x00100002].forEach((valor, i) => wav.writeUInt32LE(valor, 16 + i * 4));
  wav.write('data', 36);
  wav.writeUInt32LE(bytes, 40);
  writeFileSync(arquivo, wav);
}

test('T30 comp. 5: o Node mostra o progresso enquanto o alinhamento ainda roda', { timeout: 90_000 }, async (t) => {
  const pasta = mkdtempSync(path.join(tmpdir(), 'cinova_alinhar_longo_'));
  t.after(() => rmSync(pasta, { recursive: true, force: true }));
  const audio = path.join(pasta, 'voz.wav');
  gravarSilencio(audio, 70);
  const sinal = path.join(pasta, 'sinal');
  const resultado = path.join(pasta, 'resultado');
  // O PYTHONPATH põe o dublê de torch e torchaudio na frente dos pacotes reais.
  const env = ambienteDoFilho({
    PYTHONPATH: path.join(raiz, 'tests/duble_mms_fa'),
    DUBLE_SINAL: sinal,
    DUBLE_RESULTADO: resultado,
  });
  delete env.PYTHONUNBUFFERED;
  const programa = `const { prepararAudioVoz } = await import(${modulo('engine/audio/adaptadores_voz.ts')});
    const { interpretarRoteiro } = await import(${modulo('engine/roteiro/parser.ts')});
    const roteiro = interpretarRoteiro('titulo: Prova\\n== ab doc_abertura | | titulo="Inicio"\\nnarrador: uma fala longa\\n');
    const r = await prepararAudioVoz(roteiro, 'externo', ${JSON.stringify(pasta)}, ${JSON.stringify(pasta)}, ${JSON.stringify(audio)});
    console.log('metodo=' + r.metodo);`;

  const filho = spawn(process.execPath, ['--input-type=module', '-e', programa], { env });
  let terminal = '';
  let erros = '';
  const ler = (parte: Buffer) => {
    terminal += parte.toString('utf-8');
    if (/Alinhando a fala: \d+ de 70 s/.test(terminal) && !existsSync(sinal)) writeFileSync(sinal, '');
  };
  filho.stdout.on('data', ler);
  filho.stderr.on('data', (parte: Buffer) => {
    erros += parte.toString('utf-8');
    ler(parte);
  });
  const codigo = await new Promise((resolver) => filho.on('close', resolver));

  assert.equal(codigo, 0, erros);
  assert.match(terminal, /metodo=mms_fa/);
  assert.ok(existsSync(resultado), 'o alinhamento não passou por uma segunda janela');
  assert.equal(readFileSync(resultado, 'utf-8'), 'na hora', 'a mensagem só chegou depois');
});
