// Itens que melhoram o vídeo e não impedem o uso: só geram aviso.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import path from 'node:path';
import { RAIZ } from '../../engine/caminhos.ts';
import { comandosDoSistema, EH_ARCH } from './comandos_do_sistema.ts';
import { relatar } from './relatorio.ts';

const FONTE_DE_RESERVA = 'DejaVu Sans';
const ORIGEM_DOS_MODELOS = 'https://github.com/thewh1teagle/kokoro-onnx/releases/download/model-files-v1.0';
const MODELOS_DE_VOZ = ['kokoro-v1.0.onnx', 'voices-v1.0.bin'];

// O plano B das legendas. O Windows não usa o fontconfig para isto.
export function conferirFonteDeReserva(): void {
  if (process.platform !== 'linux') return;
  const r = spawnSync('fc-match', ['-f', '%{family}', FONTE_DE_RESERVA], { encoding: 'utf-8' });
  if (r.stdout?.includes(FONTE_DE_RESERVA)) return relatar('OK', `fonte de reserva (${FONTE_DE_RESERVA})`);
  const comando = comandosDoSistema(process.platform, EH_ARCH).fonte;
  relatar('AVISO', `fonte de reserva (${FONTE_DE_RESERVA}) ausente. Instale com: ${comando}`);
}

// Sem variável de shell: o mesmo comando roda no bash e no fish.
export function conferirVozLocal(): void {
  const faltam = MODELOS_DE_VOZ.filter((nome) => !existsSync(path.join(RAIZ, 'assets', 'modelos_tts', nome)));
  if (!faltam.length) return relatar('OK', 'voz local (Kokoro)');
  const comandos = faltam.map(
    (nome) => `  curl -fL --create-dirs ${ORIGEM_DOS_MODELOS}/${nome} -o assets/modelos_tts/${nome}`,
  );
  relatar('AVISO', ['voz local (Kokoro) ausente. É opcional. Para instalar:', ...comandos].join('\n'));
}
