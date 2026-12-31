// T60: os comandos que o preparo mostra no sistema onde o teste roda, escritos à vista.
import { existsSync } from 'node:fs';

export const NO_WINDOWS = process.platform === 'win32';
/** Arch é o Linux com o arquivo /usr/bin/pacman; o PATH não conta. */
export const NO_ARCH = process.platform === 'linux' && existsSync('/usr/bin/pacman');

function escolher(windows: string, arch: string, outroLinux: string): string {
  if (NO_WINDOWS) return windows;
  return NO_ARCH ? arch : outroLinux;
}

export const INSTALAR_FFMPEG = escolher(
  'winget install Gyan.FFmpeg', 'sudo pacman -S --needed ffmpeg', 'sudo apt install ffmpeg',
);
export const INSTALAR_PYTHON = escolher(
  'winget install Python.Python.3.12', 'sudo pacman -S --needed python', 'sudo apt install python3 python3-venv',
);
/** O que instalar quando só há Python fora do intervalo. */
export const INSTALAR_PYTHON_ACEITO = escolher(
  'winget install Python.Python.3.12',
  'sudo pacman -S --needed uv',
  'sudo apt install python3.12 python3.12-venv',
);
