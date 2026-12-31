// O comando que instala cada item, por sistema. O preparo só mostra: nunca executa.
import { existsSync } from 'node:fs';

export type ComandosDoSistema = {
  ffmpeg: string;
  python: string;
  pythonAceito: string; // quando o Python que existe está fora do intervalo
  fonte: string;
  bibliotecasDoChrome: string;
};

const NO_WINDOWS: ComandosDoSistema = {
  ffmpeg: 'winget install Gyan.FFmpeg',
  python: 'winget install Python.Python.3.12',
  pythonAceito: 'winget install Python.Python.3.12',
  fonte: '',
  bibliotecasDoChrome: '',
};

const NO_ARCH: ComandosDoSistema = {
  ffmpeg: 'sudo pacman -S --needed ffmpeg',
  python: 'sudo pacman -S --needed python',
  pythonAceito:
    'sudo pacman -S --needed uv && uv python install 3.14 && uv python update-shell (depois, abra outro terminal)',
  fonte: 'sudo pacman -S --needed ttf-dejavu',
  bibliotecasDoChrome: 'sudo pacman -S --needed nss',
};

const NOS_OUTROS: ComandosDoSistema = {
  ffmpeg: 'sudo apt install ffmpeg',
  python: 'sudo apt install python3 python3-venv',
  pythonAceito: 'sudo apt install python3.12 python3.12-venv',
  fonte: 'sudo apt install fonts-dejavu-core',
  bibliotecasDoChrome: 'sudo apt install libnss3',
};

export function comandosDoSistema(plataforma: NodeJS.Platform, ehArch: boolean): ComandosDoSistema {
  if (plataforma === 'win32') return NO_WINDOWS;
  return ehArch ? NO_ARCH : NOS_OUTROS;
}

// Procura o arquivo, não o PATH: no Debian há um jogo chamado `pacman`.
export const EH_ARCH = process.platform === 'linux' && existsSync('/usr/bin/pacman');
