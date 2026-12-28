// `conferir --folha`: não mexe na prévia, na qualidade nem no estado do projeto.
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { RAIZ_DADOS } from '../caminhos.ts';
import type { CenaRoteiro, ManifestoProjeto } from '../contratos.ts';
import { resolverImagensDasCenas } from '../midia/imagens_das_cenas.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { escolherCenasDaFolha, manterSelosNaTela, QUADROS_DA_FOLHA, renderizarFolhaRapida } from '../render/folha_rapida.ts';
import { carregarManifestoPorId, salvarManifesto } from './orquestrador.ts';
import {
  calcularHashAudio,
  faltaAudioExterno,
  lerRoteiroDoProjeto,
  lerTimelineEmCache,
  montarTimelineDoProjeto,
} from './timeline_do_projeto.ts';

function escolherIds(cenas: CenaRoteiro[], pedidas: string[] | undefined): Set<string> {
  if (!pedidas) return new Set(escolherCenasDaFolha(cenas).map((c) => c.id));
  const ausentes = pedidas.filter((id) => !cenas.some((c) => c.id === id));
  if (ausentes.length) throw new Error(`Cena "${ausentes.join('", "')}" não existe no roteiro.`);
  const ids = new Set(pedidas);
  if (!ids.size || ids.size > QUADROS_DA_FOLHA) {
    throw new Error(`Use --cenas com 1 a ${QUADROS_DA_FOLHA} cenas.`);
  }
  return ids;
}

// Só o vínculo e a origem da imagem buscada: a prévia passa a usar a mesma.
function gravarImagensBuscadas(idProjeto: string, resolvido: ManifestoProjeto): void {
  const gravado = carregarManifestoPorId(idProjeto);
  const buscadas = Object.entries(resolvido.imagens_por_cena ?? {}).filter(
    ([chave, v]) => v.busca && gravado.imagens_por_cena?.[chave]?.caminho !== v.caminho,
  );
  if (!buscadas.length) return;
  gravado.imagens_por_cena = { ...gravado.imagens_por_cena, ...Object.fromEntries(buscadas) };
  const caminhos = new Set(buscadas.map(([, v]) => v.caminho));
  const jaGravados = new Set(gravado.assets.map((a) => a.caminho_no_projeto));
  gravado.assets.push(...resolvido.assets.filter((a) => caminhos.has(a.caminho_no_projeto) && !jaGravados.has(a.caminho_no_projeto)));
  salvarManifesto(gravado, { manterData: true });
}

export async function gerarFolhaRapida(
  idProjeto: string,
  pedidas?: string[],
): Promise<{ folha: string; cenas: string[]; avisos: string[] }> {
  const manifesto = carregarManifestoPorId(idProjeto);
  const perfil = carregarPerfil(manifesto.perfil);
  const pasta = path.join(RAIZ_DADOS, manifesto.caminhos.pasta_projeto);
  const { textoRoteiro, roteiro } = lerRoteiroDoProjeto(manifesto, perfil, pasta);
  const ids = escolherIds(roteiro.cenas, pedidas);
  if (faltaAudioExterno(manifesto, roteiro)) throw new Error('Aguardando envio do áudio externo (ElevenLabs).');

  mkdirSync(path.join(pasta, 'intermediarios'), { recursive: true });
  await resolverImagensDasCenas(roteiro, manifesto, pasta);
  gravarImagensBuscadas(idProjeto, manifesto);
  const hash = calcularHashAudio(textoRoteiro, roteiro, manifesto, perfil, pasta);
  const timeline = lerTimelineEmCache(manifesto, hash, roteiro, pasta) ?? (await montarTimelineDoProjeto(manifesto, roteiro, perfil, pasta));
  const comSelos = timeline.cenas.filter((c) => ids.has(c.id)).map(manterSelosNaTela);
  const cenas = comSelos.map((c) => c.cena);
  const folha = path.join(pasta, 'intermediarios', 'folha_rapida.jpg');
  await renderizarFolhaRapida({ timeline, cenas, pastaProjeto: pasta, saidaJpg: folha });
  return { folha, cenas: cenas.map((c) => c.id), avisos: comSelos.flatMap((c) => c.avisos) };
}
