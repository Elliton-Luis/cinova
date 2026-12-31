// A pasta do corte, dentro da live: um número livre, o vídeo, a ficha e a troca no fim.
import { mkdirSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { slugificar } from '../midia/slugificar.ts';
import { comTrava } from '../midia/trava_de_arquivo.ts';
import { nomearTemporario, trocarVideoAnterior } from '../render/troca_do_video.ts';

// Nenhum caminho absoluto: a pasta da live muda de lugar e de computador.
export type FichaDoCorte = {
  titulo: string;
  de_s: number;
  ate_s: number;
  palavras: string; // relativo à pasta da live
  marca: string | null;
  mascara: string | null; // nome do arquivo na pasta da marca
  duracao_s: number;
  lufs: number | null;
  pico_dbtp: number | null;
};

function criarPastaNumerada(pastaDaLive: string, titulo: string): string {
  const cortes = path.join(pastaDaLive, 'cortes');
  return comTrava(path.join(cortes, '.numero'), () => {
    const numeros = readdirSync(cortes).map((nome) => Number(/^(\d+)_/.exec(nome)?.[1] ?? 0));
    const numero = String(Math.max(0, ...numeros) + 1).padStart(2, '0');
    const pasta = path.join(cortes, `${numero}_${slugificar(titulo)}`);
    mkdirSync(pasta);
    return pasta;
  });
}

// Se `gravar` ou a troca falhar, a pasta do corte sai inteira.
export async function publicarCorte(
  pastaDaLive: string,
  titulo: string,
  gravar: (parcial: string) => Promise<FichaDoCorte>,
): Promise<{ video: string; ficha: FichaDoCorte }> {
  const pasta = criarPastaNumerada(pastaDaLive, titulo);
  const video = path.join(pasta, 'video.mp4');
  const parcial = nomearTemporario(video);
  try {
    const ficha = await gravar(parcial);
    writeFileSync(path.join(pasta, 'corte.json'), `${JSON.stringify(ficha, null, 2)}\n`, 'utf-8');
    await trocarVideoAnterior(parcial, video);
    return { video, ficha };
  } catch (falha) {
    rmSync(pasta, { recursive: true, force: true });
    throw falha;
  }
}
