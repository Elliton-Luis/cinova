// Os sons que são gravações do projeto: os listados em assets/sons/origens.json.
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_ASSETS, DIR_SONS_DO_REPOSITORIO } from '../caminhos.ts';

export function listarGravacoesComOrigem(): Set<string> {
  // A pasta de dados pode ficar fora do repositório: valem as duas listas.
  const listas = [DIR_SONS_DO_REPOSITORIO, path.join(DIR_ASSETS, 'sons')]
    .map((pasta) => path.join(pasta, 'origens.json'))
    .filter((arquivo) => existsSync(arquivo));
  return new Set(listas.flatMap((arquivo) => Object.keys(JSON.parse(readFileSync(arquivo, 'utf-8')))));
}

// A cópia do repositório vale também com a pasta de dados em outro lugar.
export function localizarGravacaoDoRepositorio(nome: string): string | null {
  const arquivo = path.join(DIR_SONS_DO_REPOSITORIO, `${nome}.wav`);
  return listarGravacoesComOrigem().has(nome) && existsSync(arquivo) ? arquivo : null;
}

// null quando o som não é uma gravação. Gravação não se sintetiza: só o Git devolve o arquivo.
export function buscarGravacao(nome: string): string | null {
  if (!listarGravacoesComOrigem().has(nome)) return null;
  const arquivo = localizarGravacaoDoRepositorio(nome);
  if (arquivo) return arquivo;
  const caminho = `assets/sons/${nome}.wav`;
  throw new Error(`Falta a gravação "${caminho}". Recupere o arquivo com: git checkout -- ${caminho}`);
}
