// Um perfil novo é a cópia de outro: perfil.json e REGRAS.md, com id e nome próprios.
import { existsSync, mkdirSync, readFileSync, renameSync, rmSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { DIR_PERFIS } from './caminhos.ts';
import { listarIdsPerfis } from './perfis_loader.ts';

const SNAKE_CASE = /^[a-z0-9]+(_[a-z0-9]+)*$/;

const trocarCampo = (json: string, campo: string, valor: string): string =>
  json.replace(new RegExp(`("${campo}"\\s*:\\s*)"(?:[^"\\\\]|\\\\.)*"`), (_, inicio: string) => inicio + JSON.stringify(valor));

const escreverAviso = (id: string, nome: string, base: string): string => `> **Perfil novo: ${nome} (\`${id}\`), copiado de \`${base}\`.**
> Veio da base: as regras abaixo, as cenas, as cores, as fontes, os sons, a mixagem e os estilos de thumb.
> Mude agora: o tom, o ritmo e as proibições neste arquivo.
> Mude em \`perfis/${id}/perfil.json\`: \`descricao\`, \`tema\`, \`legenda\`, \`mixagem\`, \`foley_padrao\` e \`thumb\`.
> Apague este aviso quando as regras forem suas.

`;

export function criarPerfil(id: string, base: string, nome?: string): string {
  if (!SNAKE_CASE.test(id)) throw new Error(`Id de perfil inválido: "${id}" (use snake_case).`);
  const destino = path.join(DIR_PERFIS, id);
  if (existsSync(destino)) throw new Error(`O perfil "${id}" já existe.`);
  const disponiveis = listarIdsPerfis();
  if (!disponiveis.includes(base)) {
    throw new Error(`A base "${base}" não existe. Disponíveis: ${disponiveis.join(', ')}.`);
  }
  const nomeFinal = nome?.trim() || id.split('_').map((p) => p[0].toUpperCase() + p.slice(1)).join(' ');
  const origem = path.join(DIR_PERFIS, base);
  const json = readFileSync(path.join(origem, 'perfil.json'), 'utf-8');
  const arqRegras = path.join(origem, 'REGRAS.md');
  const regras = existsSync(arqRegras) ? readFileSync(arqRegras, 'utf-8') : '';
  // Pasta com "_" não é listada: o perfil só aparece completo.
  const parcial = path.join(DIR_PERFIS, `_novo_${id}`);
  try {
    rmSync(parcial, { recursive: true, force: true }); // sobra de uma queda
    mkdirSync(parcial);
    writeFileSync(path.join(parcial, 'perfil.json'), trocarCampo(trocarCampo(json, 'id', id), 'nome', nomeFinal), 'utf-8');
    writeFileSync(path.join(parcial, 'REGRAS.md'), escreverAviso(id, nomeFinal, base) + regras, 'utf-8');
    renameSync(parcial, destino);
  } finally {
    rmSync(parcial, { recursive: true, force: true });
  }
  return destino;
}
