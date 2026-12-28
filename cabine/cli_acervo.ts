import { separarProjetos } from '../engine/ciclo/orquestrador.ts';
import { lerRoteirosDosProjetos } from '../engine/ciclo/roteiros_dos_projetos.ts';
import { carregarIndiceAcervo, type ItemAcervo } from '../engine/midia/acervo.ts';
import { combinaComBusca } from '../engine/midia/ficha_do_acervo.ts';
import { anotarNaFicha, medirAcervo } from '../engine/midia/gravacao_da_ficha.ts';
import { contarUsosDoAcervo } from '../engine/midia/uso_do_acervo.ts';

const USO =
  'Uso: npm run -s cli -- acervo [imagens|musicas] [--busca="..."] | acervo medir | acervo anotar <id|caminho> campo="valor"';
const TIPOS_LISTADOS: Record<string, ItemAcervo['tipo'][]> = {
  tudo: ['imagem', 'musica'],
  imagens: ['imagem'],
  musicas: ['musica'],
};
const VAZIO = '-';

function escreverLinha(item: ItemAcervo, usos: number): string {
  const { autor, titulo, ideias, clima, foco, largura, altura, lufs } = item.ficha ?? {};
  const obra = [autor, titulo && `"${titulo}"`].filter(Boolean).join(', ') || VAZIO;
  const climas = `clima: ${clima?.join(', ') ?? VAZIO}`;
  const medidas =
    item.tipo === 'musica'
      ? [climas, `LUFS: ${lufs ?? VAZIO}`]
      : [`ideias: ${ideias?.join(', ') ?? VAZIO}`, climas, `foco: ${foco ?? VAZIO}`, `${largura ?? '?'}x${altura ?? '?'}`];
  return [item.caminho_relativo, obra, ...medidas, `usos: ${usos}`, `id: ${item.id}`].join(' | ');
}

function listarAcervo(sub: string, busca: string): void {
  const tipos = TIPOS_LISTADOS[sub];
  if (!tipos) throw new Error(USO);
  const itens = carregarIndiceAcervo().itens.filter((i) => tipos.includes(i.tipo) && combinaComBusca(i, busca));
  if (!itens.length && busca) {
    console.log(`Nada no acervo para "${busca}". Use busca_imagem no roteiro.`);
    return;
  }
  const usos = contarUsosDoAcervo(lerRoteirosDosProjetos(separarProjetos().projetos));
  for (const item of itens) console.log(escreverLinha(item, usos.get(item.caminho_relativo)?.length ?? 0));
}

function anotar([id, ...pares]: string[]): void {
  if (!id || !pares.length || pares.some((p) => !p.includes('='))) throw new Error(USO);
  anotarNaFicha(id, pares.map((par) => {
    const i = par.indexOf('=');
    return [par.slice(0, i), par.slice(i + 1).replace(/^"(.*)"$/, '$1')];
  }));
  console.log(`Ficha gravada: ${id}`);
}

export async function rodarComandoAcervo([sub = 'tudo', ...resto]: string[], busca: string | boolean = ''): Promise<void> {
  if (sub === 'anotar') return anotar(resto);
  if (sub === 'medir') {
    const { medidos, falhas } = await medirAcervo();
    console.log(`Itens medidos: ${medidos}`);
    for (const arquivo of falhas) console.log(`  sem medida: ${arquivo}`);
    return;
  }
  if (typeof busca !== 'string') throw new Error(USO);
  listarAcervo(sub, busca.trim());
}
