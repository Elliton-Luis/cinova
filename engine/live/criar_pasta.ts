// Escolhe o lugar do original em `lives/` e o leva para lá. Quem chama segura a trava.
import { existsSync, mkdirSync, readdirSync, renameSync, rmdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { DIR_LIVES } from '../caminhos.ts';
import { slugificar } from '../midia/slugificar.ts';
import { repetirSeOcupado, trocarPorRenomeacao } from '../midia/trava_de_arquivo.ts';
import { FalhaDaLive } from './falha_da_live.ts';
import { lerFicha, lerFichaBruta, NOME_DA_FICHA, temOriginal, type FichaDaLive, type Live } from './ler_live.ts';

export type LiveGuardada = Live & { repetido: boolean };

// Uma ficha deste vídeo com um campo inválido para tudo: ignorá-la criaria uma segunda pasta.
function listarLivesDoId(id: string): Live[] {
  return readdirSync(DIR_LIVES, { withFileTypes: true })
    .filter((item) => item.isDirectory())
    .flatMap((item) => {
      const pasta = path.join(DIR_LIVES, item.name);
      if (lerFichaBruta(pasta)?.id !== id) return [];
      const ficha = lerFicha(pasta);
      if (!ficha) {
        throw new FalhaDaLive('live_invalida', `O ${NOME_DA_FICHA} de lives/${item.name} é deste vídeo e não vale.`);
      }
      return [{ pasta, nome: item.name, ficha }];
    });
}

function criarPastaLivre(nome: string): string {
  const agora = new Date();
  const doisDigitos = (numero: number) => String(numero).padStart(2, '0');
  const dia = `${agora.getFullYear()}_${doisDigitos(agora.getMonth() + 1)}_${doisDigitos(agora.getDate())}`;
  const base = path.join(DIR_LIVES, `${dia}_${slugificar(nome)}`);
  for (let numero = 1; ; numero++) {
    const pasta = numero === 1 ? base : `${base}_${numero}`;
    try {
      mkdirSync(pasta);
      return pasta;
    } catch (falha) {
      if ((falha as NodeJS.ErrnoException).code !== 'EEXIST') throw falha;
    }
  }
}

const gravarFicha = (pasta: string, ficha: FichaDaLive): void =>
  trocarPorRenomeacao(path.join(pasta, NOME_DA_FICHA), `${JSON.stringify(ficha, null, 2)}\n`);

const mover = (origem: string, pasta: string, ficha: FichaDaLive): void =>
  repetirSeOcupado(() => renameSync(origem, path.join(pasta, ficha.original)));

// É assim que o dono e a marca se gravam depois: a mesma live, com o que faltava.
export function atualizar(live: Live, { dono, marca }: Pick<FichaDaLive, 'dono' | 'marca'>): LiveGuardada {
  const nova = { ...live.ficha, dono: dono ?? live.ficha.dono, marca: marca ?? live.ficha.marca };
  if (nova.dono !== live.ficha.dono || nova.marca !== live.ficha.marca) gravarFicha(live.pasta, nova);
  return { ...live, ficha: nova, repetido: true };
}

// Queda no meio de uma chamada anterior: a ficha ficou e o original não chegou.
function completar(live: Live, origem: string, ficha: FichaDaLive): LiveGuardada {
  const nova = { ...ficha, dono: ficha.dono ?? live.ficha.dono, marca: ficha.marca ?? live.ficha.marca };
  mover(origem, live.pasta, nova);
  gravarFicha(live.pasta, nova);
  return { ...live, ficha: nova, repetido: false };
}

function criar(nome: string, origem: string, ficha: FichaDaLive): LiveGuardada {
  const pasta = criarPastaLivre(nome);
  try {
    gravarFicha(pasta, ficha);
    mover(origem, pasta, ficha);
  } catch (falha) {
    // Só sai o que esta chamada criou. `rmdir` não apaga uma pasta com conteúdo.
    rmSync(path.join(pasta, NOME_DA_FICHA), { force: true });
    rmdirSync(pasta);
    throw falha;
  }
  return { pasta, nome: path.basename(pasta), ficha, repetido: false };
}

export function colocarNaPasta(nome: string, origem: string, ficha: FichaDaLive): LiveGuardada {
  const mesmas = listarLivesDoId(ficha.id);
  const pronta = mesmas.find(temOriginal);
  if (pronta) return atualizar(pronta, ficha);
  const incompleta = mesmas.find((live) => !existsSync(path.join(live.pasta, live.ficha.original)));
  return incompleta ? completar(incompleta, origem, ficha) : criar(nome, origem, ficha);
}
