// Assinatura do código que decide os tempos: entra na chave do cache da timeline e dos sons.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { arquivosDeTempoDaCena } from '../../perfis/catalogo_cenas.ts';
import { DIR_ENGINE, DIR_PERFIS } from '../caminhos.ts';
import type { PerfilVideo, RoteiroParsed } from '../contratos.ts';

// O alinhamento da fala não entra: ele tem o cache dele e não se repete.
const ARQUIVOS_DA_ENGINE = [
  'audio/timeline.ts',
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

export function assinarRegrasDeTempo(roteiro: RoteiroParsed, perfil: PerfilVideo): string {
  const dasCenas = roteiro.cenas.filter((c) => perfil.cenas_permitidas.includes(c.tipo));
  const doPerfil = new Set(dasCenas.flatMap((c) => arquivosDeTempoDaCena(c.tipo)));
  // Perfil que não usa estes tempos não muda: a chave do áudio dele fica como era.
  if (!doPerfil.size) return '';
  const caminhos = [
    ...ARQUIVOS_DA_ENGINE.map((a) => path.join(DIR_ENGINE, a)),
    ...ARQUIVOS_DOS_PERFIS.map((a) => path.join(DIR_PERFIS, a)),
    ...[...doPerfil].sort().map((a) => path.join(DIR_PERFIS, a)),
  ];
  const hash = createHash('sha1');
  // O fim de linha muda de um computador para outro, e a regra não.
  for (const caminho of caminhos) hash.update(readFileSync(caminho, 'utf-8').replace(/\r\n/g, '\n'));
  return hash.digest('hex').slice(0, 12);
}
