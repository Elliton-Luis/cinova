// Assinatura do código que decide os tempos: entra na chave do cache da timeline e dos sons.
import { createHash } from 'node:crypto';
import { existsSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { arquivosDeTempoDaCena } from '../../perfis/catalogo_cenas.ts';
import { DIR_ASSETS, DIR_ENGINE, DIR_PERFIS } from '../caminhos.ts';
import type { PerfilVideo, RoteiroParsed } from '../contratos.ts';
import { localizarGravacaoDoRepositorio } from '../midia/gravacoes_do_acervo.ts';
import { SONS_DO_FILME, usaSomDoFilme } from '../roteiro/som_do_filme.ts';

// O alinhamento da fala não entra: ele tem o cache dele e não se repete.
const ARQUIVOS_DA_ENGINE = [
  'audio/timeline.ts',
  'audio/pausas_na_timeline.ts',
  'audio/sons_da_timeline.ts',
  'roteiro/tempo_dos_elementos.ts',
  'roteiro/tempo_de_leitura.ts',
  'roteiro/comeco_vazio.ts',
  'roteiro/selos.ts',
  'roteiro/palavras.ts',
  'roteiro/filme_antigo.ts',
  'midia/logos.ts',
];
const ARQUIVOS_DOS_PERFIS = ['catalogo_cenas.ts', '_base/leitura_de_params.ts'];
// Só contam para quem usa o som do filme.
const ARQUIVOS_DO_SOM_DO_FILME = [
  'roteiro/som_do_filme.ts',
  'roteiro/filme_antigo.ts',
  'roteiro/comeco_vazio.ts',
  'audio/som_do_filme.ts',
  'audio/mixagem.ts',
  'audio/teto_dos_efeitos.ts',
];

// A gravação que a mixagem vai usar: a da pasta de dados ou a do repositório.
function listarGravacoesDoFilme(): string[] {
  return SONS_DO_FILME.map((som) => {
    const nosDados = path.join(DIR_ASSETS, 'sons', `${som}.wav`);
    return existsSync(nosDados) ? nosDados : localizarGravacaoDoRepositorio(som);
  }).filter((arquivo) => arquivo !== null);
}

export function assinarRegrasDeTempo(roteiro: RoteiroParsed, perfil: PerfilVideo): string {
  const dasCenas = roteiro.cenas.filter((c) => perfil.cenas_permitidas.includes(c.tipo));
  const doPerfil = new Set(dasCenas.flatMap((c) => arquivosDeTempoDaCena(c.tipo)));
  const dosTempos = doPerfil.size
    ? [
        ...ARQUIVOS_DA_ENGINE.map((a) => path.join(DIR_ENGINE, a)),
        ...ARQUIVOS_DOS_PERFIS.map((a) => path.join(DIR_PERFIS, a)),
        ...[...doPerfil].sort().map((a) => path.join(DIR_PERFIS, a)),
      ]
    : [];
  const comSomDoFilme = usaSomDoFilme(roteiro, perfil);
  const doSom = comSomDoFilme ? ARQUIVOS_DO_SOM_DO_FILME.map((a) => path.join(DIR_ENGINE, a)) : [];
  const caminhos = [...dosTempos, ...doSom];
  // Perfil que não usa estes tempos nem o som do filme não muda: a chave do áudio dele fica como era.
  if (!caminhos.length) return '';
  const hash = createHash('sha1');
  // O fim de linha muda de um computador para outro, e a regra não.
  for (const caminho of caminhos) hash.update(readFileSync(caminho, 'utf-8').replace(/\r\n/g, '\n'));
  for (const gravacao of comSomDoFilme ? listarGravacoesDoFilme() : []) hash.update(readFileSync(gravacao));
  return hash.digest('hex').slice(0, 12);
}
