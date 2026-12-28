// Lê o roteiro.txt dos outros projetos, do mais novo ao mais antigo.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { ManifestoProjeto } from '../contratos.ts';
import { aplicarVinculosDeImagens } from '../midia/imagens_das_cenas.ts';
import type { RoteiroDeProjeto } from '../midia/uso_do_acervo.ts';
import { interpretarRoteiro } from '../roteiro/parser.ts';

// Sem roteiro.txt, ou com um antigo que não se lê mais, o projeto não conta.
function lerRoteiroDe(projeto: ManifestoProjeto): RoteiroDeProjeto[] {
  try {
    const arquivo = path.join(RAIZ_DADOS, projeto.caminhos.pasta_projeto, projeto.caminhos.roteiro);
    const roteiro = interpretarRoteiro(readFileSync(arquivo, 'utf-8'), { perfilPadrao: projeto.perfil });
    // A imagem que `busca_imagem` trouxe não está no roteiro, só no manifesto.
    aplicarVinculosDeImagens(roteiro, projeto.imagens_por_cena);
    return [{ projeto: projeto.id, perfil: projeto.perfil, roteiro }];
  } catch {
    return [];
  }
}

export function lerRoteirosDosProjetos(projetos: ManifestoProjeto[], pastaAtual?: string): RoteiroDeProjeto[] {
  // `relative` ignora a caixa no Windows: vazio quer dizer a mesma pasta.
  const ehAtual = (p: ManifestoProjeto) =>
    Boolean(pastaAtual) && path.relative(path.resolve(RAIZ_DADOS, p.caminhos.pasta_projeto), path.resolve(pastaAtual!)) === '';
  return projetos
    .filter((p) => !ehAtual(p))
    .sort((a, b) => String(b.criado_em).localeCompare(String(a.criado_em)))
    .flatMap(lerRoteiroDe);
}
