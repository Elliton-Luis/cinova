// T61: carregado no processo do cli com --import. Faz a mudanca de input/lives/ falhar, parar ou demorar.
import fs from 'node:fs';
import { syncBuiltinESMExports } from 'node:module';

const modo = process.env.HS_FALHA_DA_MUDANCA ?? '';
const daEntrada = (origem: unknown) => String(origem).replaceAll('\\', '/').includes('/input/lives/');
const avisar = (o: string) => process.stderr.write(`[falha injetada: ${o}]\n`);
const erro = (code: string) => Object.assign(new Error(`${code} injetado`), { code });
const morrer = (onde: string) => {
  avisar(onde);
  process.exit(7);
};

function antesDeRenomear(origem: unknown): void {
  if (!daEntrada(origem)) return;
  avisar('rename');
  if (modo === 'devagar') Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 700);
  if (modo === 'recusa') throw erro('EPERM');
  if (modo === 'morre') morrer('parou no rename');
  if (modo.startsWith('outro_disco')) throw erro('EXDEV');
}

const { renameSync, rename, copyFileSync, copyFile } = fs;
const renameDePromessa = fs.promises.rename;
const copyDePromessa = fs.promises.copyFile;

fs.renameSync = (origem, destino) => {
  antesDeRenomear(origem);
  renameSync(origem, destino);
};
fs.rename = ((origem: string, destino: string, fim: (e: unknown) => void) => {
  try {
    antesDeRenomear(origem);
  } catch (e) {
    return void process.nextTick(fim, e);
  }
  rename(origem, destino, fim);
}) as typeof fs.rename;
fs.promises.rename = async (origem, destino) => {
  antesDeRenomear(origem);
  await renameDePromessa(origem, destino);
};

/** Devolve true quando a copia ja foi feita pela metade (ou o processo parou). */
function copiarErrado(origem: unknown, destino: unknown): boolean {
  if (!daEntrada(origem)) return false;
  if (modo !== 'outro_disco_curto' && modo !== 'outro_disco_morre') return false;
  const bytes = fs.readFileSync(String(origem));
  fs.writeFileSync(String(destino), bytes.subarray(0, Math.floor(bytes.length / 2)));
  if (modo === 'outro_disco_morre') morrer('parou na copia');
  avisar('copia curta');
  return true;
}

fs.copyFileSync = (origem, destino, m) => {
  if (!copiarErrado(origem, destino)) copyFileSync(origem, destino, m);
};
fs.copyFile = ((origem: string, destino: string, ...resto: unknown[]) => {
  const fim = resto.at(-1) as (e: unknown) => void;
  if (copiarErrado(origem, destino)) return void process.nextTick(fim, null);
  (copyFile as (...a: unknown[]) => void)(origem, destino, ...resto);
}) as typeof fs.copyFile;
fs.promises.copyFile = async (origem, destino, m) => {
  if (!copiarErrado(origem, destino)) await copyDePromessa(origem, destino, m);
};

syncBuiltinESMExports();
