// Leva o original de `input/lives/` para a pasta da live. O original nunca deixa de existir num dos dois.
import {
  chmodSync, closeSync, copyFileSync, existsSync, fsyncSync, lstatSync, mkdirSync, openSync, realpathSync, rmSync,
  statSync, type Stats,
} from 'node:fs';
import path from 'node:path';
import { identificarArquivo } from '../audio/bruto/identidade.ts';
import { lerOrigem } from '../audio/bruto/ler_origem.ts';
import { DIR_INPUT_LIVES, DIR_LIVES } from '../caminhos.ts';
import { comTrava } from '../midia/trava_de_arquivo.ts';
import { atualizar, colocarNaPasta, type LiveGuardada } from './criar_pasta.ts';
import { FalhaDaLive } from './falha_da_live.ts';
import { apagarParciaisMortos, nomearParcial } from './parciais.ts';
import {
  exigirOriginal, FORMATO_DA_MARCA, lerFicha, lerLive, NOME_DA_FICHA, VERSAO_DA_FICHA, type FichaDaLive, type Live,
} from './ler_live.ts';

const OCUPADO = new Set(['ENOENT', 'EPERM', 'EACCES', 'EBUSY']);

export type PedidoDeGuarda = { arquivo: string; nome?: string; dono?: string; marca?: string };

export type Guarda = LiveGuardada & { origem_nao_apagada: boolean; ja_na_pasta?: boolean };

const emUso = () => new FalhaDaLive('arquivo_em_uso', 'O arquivo está em uso ou ainda está sendo gravado.');

const codigoDe = (falha: unknown): string => (falha as NodeJS.ErrnoException).code ?? '';

// O arquivo é o original que já está em `lives/<pasta>/`? Um atalho não conta.
function reconhecerOriginalGuardado(arquivo: string): Live | undefined {
  const estado = lstatSync(arquivo, { throwIfNoEntry: false });
  if (!estado?.isFile() || !existsSync(DIR_LIVES)) return undefined;
  const partes = path.relative(realpathSync.native(DIR_LIVES), realpathSync.native(arquivo)).split(path.sep);
  if (partes.length !== 2 || partes[0] === '..') return undefined;
  const pasta = path.join(DIR_LIVES, partes[0]!);
  const ficha = lerFicha(pasta);
  // Sem este erro, a resposta seria `fora_de_input`, que manda tirar o original da pasta.
  if (!ficha && existsSync(path.join(pasta, NOME_DA_FICHA))) {
    throw new FalhaDaLive('live_invalida', `O ${NOME_DA_FICHA} da pasta ${partes[0]} não vale.`);
  }
  return ficha?.original === partes[1] ? { pasta, nome: partes[0]!, ficha } : undefined;
}

// Nada se move: só a ficha ganha o dono ou a marca.
function atualizarGuardada(live: Live, { dono, marca }: PedidoDeGuarda): Guarda {
  exigirOriginal(live);
  const guardada = sobTrava(() => {
    const atual = lerLive(live.pasta);
    return atualizar(atual, { dono: dono?.trim() || null, marca: marca ?? null });
  });
  return { ...guardada, origem_nao_apagada: false, ja_na_pasta: true };
}

function conferirLugar(arquivo: string): Stats {
  mkdirSync(DIR_INPUT_LIVES, { recursive: true });
  const estado = lstatSync(arquivo);
  if (estado.isSymbolicLink()) throw new FalhaDaLive('arquivo_invalido', 'O arquivo é um atalho.');
  const pasta = realpathSync.native(path.dirname(arquivo));
  if (path.relative(realpathSync.native(DIR_INPUT_LIVES), pasta) !== '') {
    throw new FalhaDaLive('fora_de_input', 'A live entra por input/lives/.');
  }
  return estado;
}

function exigirSemMudanca(arquivo: string, antes: Stats): void {
  const agora = statSync(arquivo, { throwIfNoEntry: false });
  if (!agora || agora.size !== antes.size || agora.mtimeMs !== antes.mtimeMs) throw emUso();
}

async function montarFicha(pedido: PedidoDeGuarda, antes: Stats): Promise<FichaDaLive> {
  const { origem } = await lerOrigem(pedido.arquivo);
  const id = await identificarArquivo(pedido.arquivo);
  exigirSemMudanca(pedido.arquivo, antes);
  const extensao = path.extname(pedido.arquivo).toLowerCase().replace(/[^a-z0-9]/g, '') || 'video';
  const { duracao_s, largura, altura, fps } = origem;
  return {
    versao: VERSAO_DA_FICHA,
    id,
    original: `original.${extensao}`,
    nome_de_origem: path.basename(pedido.arquivo),
    dono: pedido.dono?.trim() || null,
    marca: pedido.marca ?? null,
    tamanho_bytes: antes.size,
    duracao_s,
    largura,
    altura,
    fps,
  };
}

const sobTrava = (acao: () => LiveGuardada): LiveGuardada => comTrava(path.join(DIR_LIVES, '.guardar'), acao);

// A origem só é apagada depois que a cópia está no disco, e não só na memória do sistema.
function gravarNoDisco(arquivo: string): void {
  // O Windows só descarrega um arquivo aberto para escrita, e a cópia herda o "somente leitura".
  try {
    chmodSync(arquivo, 0o644);
  } catch {
    // Um disco FAT no Linux não aceita permissões, e a cópia já é gravável ali.
  }
  const aberto = openSync(arquivo, 'r+');
  try {
    fsyncSync(aberto);
  } finally {
    closeSync(aberto);
  }
}

// `lives/` em outro disco: copia para um parcial, confere e só então apaga a origem.
// A cópia fica fora da trava, que vence em 10 s.
function guardarPorCopia(arquivo: string, nome: string, ficha: FichaDaLive, antes: Stats): Guarda {
  const parcial = nomearParcial(ficha.id);
  try {
    apagarParciaisMortos(ficha.id);
    copyFileSync(arquivo, parcial);
    exigirSemMudanca(arquivo, antes);
    if (statSync(parcial).size !== antes.size) throw emUso();
    gravarNoDisco(parcial);
    const guardada = sobTrava(() => colocarNaPasta(nome, parcial, ficha));
    let origem_nao_apagada = false;
    if (!guardada.repetido) {
      try {
        rmSync(arquivo);
      } catch {
        origem_nao_apagada = true;
      }
    }
    return { ...guardada, origem_nao_apagada };
  } finally {
    rmSync(parcial, { force: true });
  }
}

function moverParaLives(arquivo: string, nome: string, ficha: FichaDaLive, antes: Stats): Guarda {
  try {
    const guardada = sobTrava(() => colocarNaPasta(nome, arquivo, ficha));
    return { ...guardada, origem_nao_apagada: false };
  } catch (falha) {
    if (codigoDe(falha) !== 'EXDEV') throw falha;
    return guardarPorCopia(arquivo, nome, ficha, antes);
  }
}

export async function guardarLive(pedido: PedidoDeGuarda): Promise<Guarda> {
  if (pedido.marca !== undefined && !FORMATO_DA_MARCA.test(pedido.marca)) {
    throw new FalhaDaLive('marca_invalida', 'A marca só aceita letras minúsculas sem acento, números e `_`.');
  }
  const guardada = reconhecerOriginalGuardado(pedido.arquivo);
  if (guardada) return atualizarGuardada(guardada, pedido);
  try {
    const antes = conferirLugar(pedido.arquivo);
    const ficha = await montarFicha(pedido, antes);
    const nome = pedido.nome ?? path.parse(pedido.arquivo).name;
    return moverParaLives(pedido.arquivo, nome, ficha, antes);
  } catch (falha) {
    // Outra chamada moveu o arquivo no meio da leitura, ou um programa o segura.
    if (OCUPADO.has(codigoDe(falha)) || !existsSync(pedido.arquivo)) throw emUso();
    throw falha;
  }
}
