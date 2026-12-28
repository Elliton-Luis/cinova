import { METADADOS_CENAS } from '../../perfis/catalogo_cenas.ts';
import type { CenaRoteiro, CenaTimeline, ImagemDaCena, ManifestoProjeto, RoteiroParsed } from '../contratos.ts';
import { buscarImagens, materializarImagemNoProjeto } from './imagens.ts';
import { localizarArquivoDoRoteiro } from './arquivo_do_roteiro.ts';

// O catálogo diz que cenas aceitam foto; a engine não cita nomes de cena.
const aceitaFoto = (tipo: string): boolean => Boolean(METADADOS_CENAS[tipo]?.aceita_foto);
const IMAGEM_REMOTA = /^(https?:\/\/|data:image\/)/;

type Vinculos = Record<string, ImagemDaCena>;

// O catálogo diz os campos de imagem; sem dizer, a cena tem só `imagem`.
export const camposDeImagem = (tipo: string): string[] => METADADOS_CENAS[tipo]?.campos_de_imagem ?? ['imagem'];

export function lerImagemDaCena(cena: Pick<CenaRoteiro, 'params'>, campo = 'imagem'): string {
  const valor = cena.params[campo];
  return typeof valor === 'string' ? valor.trim() : '';
}

export function listarImagensDaCena(cena: Pick<CenaRoteiro, 'tipo' | 'params'>): string[] {
  return camposDeImagem(cena.tipo).map((campo) => lerImagemDaCena(cena, campo)).filter(Boolean);
}

// As da cena e as dos selos: tudo o que o render precisa ler.
export function listarImagensNaTela(cena: Pick<CenaTimeline, 'tipo' | 'params' | 'selos'>): string[] {
  return [...listarImagensDaCena(cena), ...(cena.selos ?? []).map((s) => s.imagem)];
}

// `imagem` mantém a chave antiga (o id da cena): os manifestos já gravados continuam válidos.
type Alvo = { cena: CenaRoteiro; campo: string; chave: string; busca?: string };

function listarAlvos(roteiro: RoteiroParsed): Alvo[] {
  return roteiro.cenas.flatMap((cena) =>
    camposDeImagem(cena.tipo).map((campo) => {
      if (campo === 'imagem') return { cena, campo, chave: cena.id, busca: cena.busca_imagem };
      const busca = lerImagemDaCena(cena, campo.replace(/imagem$/, 'busca_imagem'));
      return { cena, campo, chave: `${cena.id}:${campo}`, busca: busca || undefined };
    }),
  );
}

export function localizarImagemDoProjeto(imagem: string, pastaAbs: string): string | null {
  return localizarArquivoDoRoteiro(imagem, pastaAbs, 'imagem');
}

function temImagemUtilizavel(imagem: string, pastaAbs: string): boolean {
  return IMAGEM_REMOTA.test(imagem) || localizarImagemDoProjeto(imagem, pastaAbs) !== null;
}

// Sem isto a composição ainda pediria ao navegador o arquivo recusado.
export function descartarImagensInutilizaveis(roteiro: RoteiroParsed, pastaAbs: string): void {
  for (const { cena, campo } of listarAlvos(roteiro)) {
    const imagem = lerImagemDaCena(cena, campo);
    if (imagem && !temImagemUtilizavel(imagem, pastaAbs)) delete cena.params[campo];
  }
}

export function aplicarVinculosDeImagens(roteiro: RoteiroParsed, vinculos: Vinculos = {}): void {
  for (const { cena, campo, chave } of listarAlvos(roteiro)) {
    const vinculo = vinculos[chave];
    if (vinculo && !lerImagemDaCena(cena, campo)) cena.params[campo] = vinculo.caminho;
  }
}

export function listarCenasSemImagem(roteiro: RoteiroParsed, pastaAbs: string): string[] {
  const temImagem = (imagem: string) => Boolean(imagem) && temImagemUtilizavel(imagem, pastaAbs);
  const faltando = listarAlvos(roteiro).filter(
    ({ cena, campo, busca }) => (aceitaFoto(cena.tipo) || busca) && !temImagem(lerImagemDaCena(cena, campo)),
  );
  return [...new Set(faltando.map(({ cena }) => cena.id))];
}

// Vínculo de cena removida, com imagem escrita, com busca alterada ou sem arquivo fica de fora.
function manterVinculosValidos(roteiro: RoteiroParsed, anteriores: Vinculos, pastaAbs: string): Vinculos {
  const mantidos: Vinculos = {};
  for (const { cena, campo, chave, busca } of listarAlvos(roteiro)) {
    const vinculo = anteriores[chave];
    if (!vinculo || lerImagemDaCena(cena, campo) || vinculo.busca !== busca) continue;
    if (vinculo.busca === undefined && !aceitaFoto(cena.tipo)) continue;
    if (localizarImagemDoProjeto(vinculo.caminho, pastaAbs)) mantidos[chave] = vinculo;
  }
  return mantidos;
}

async function buscarImagemDaCena(
  chave: string,
  busca: string,
  manifesto: ManifestoProjeto,
  pastaAbs: string,
): Promise<string | null> {
  const [resultado] = await buscarImagens(busca, 1);
  if (!resultado) return null;
  let caminho: string;
  try {
    caminho = await materializarImagemNoProjeto(resultado, pastaAbs, chave);
  } catch {
    // Sem rede o render segue sem a imagem e a próxima execução busca de novo.
    return null;
  }
  if (!caminho.startsWith('assets/') && !manifesto.assets.some((a) => a.caminho_no_projeto === caminho)) {
    const id = `img_${chave.replace(':', '_')}`;
    const idLivre = !manifesto.assets.some((a) => a.id === id);
    manifesto.assets.push({
      id: idLivre ? id : `${id}_${manifesto.assets.length}`,
      tipo: 'imagem',
      caminho_no_projeto: caminho,
      origem: `${resultado.provedor}:${resultado.titulo}`,
      licenca: resultado.licenca,
      tags: busca.toLowerCase().split(/\s+/).filter(Boolean),
      reutilizavel: true,
      automatica: true,
    });
  }
  return caminho;
}

function distribuirFotosAvulsas(
  roteiro: RoteiroParsed,
  manifesto: ManifestoProjeto,
  vinculos: Vinculos,
  pastaAbs: string,
): void {
  const usadas = new Set([
    ...roteiro.cenas.flatMap(listarImagensDaCena),
    ...Object.values(vinculos).map((v) => v.caminho),
  ]);
  const avulsas = manifesto.assets
    .filter((a) => a.tipo === 'imagem' && !a.automatica && !usadas.has(a.caminho_no_projeto))
    .map((a) => a.caminho_no_projeto)
    .filter((caminho) => localizarImagemDoProjeto(caminho, pastaAbs));

  for (const { cena, campo, chave } of listarAlvos(roteiro)) {
    if (!aceitaFoto(cena.tipo) || lerImagemDaCena(cena, campo) || vinculos[chave]) continue;
    const caminho = avulsas.shift();
    if (!caminho) return;
    // Sem `busca`: se a cena tem busca_imagem, a próxima execução tenta a busca de novo.
    vinculos[chave] = { caminho };
  }
}

// Põe cada imagem no campo dela em `cena.params`, atualiza os vínculos do manifesto
// e devolve os ids das cenas que ficaram sem imagem.
export async function resolverImagensDasCenas(
  roteiro: RoteiroParsed,
  manifesto: ManifestoProjeto,
  pastaAbs: string,
): Promise<string[]> {
  const vinculos = manterVinculosValidos(roteiro, manifesto.imagens_por_cena ?? {}, pastaAbs);
  for (const { cena, campo, chave, busca } of listarAlvos(roteiro)) {
    if (!busca || lerImagemDaCena(cena, campo) || vinculos[chave]) continue;
    const caminho = await buscarImagemDaCena(chave, busca, manifesto, pastaAbs);
    if (caminho) vinculos[chave] = { caminho, busca };
  }
  distribuirFotosAvulsas(roteiro, manifesto, vinculos, pastaAbs);
  manifesto.imagens_por_cena = vinculos;
  aplicarVinculosDeImagens(roteiro, vinculos);
  descartarImagensInutilizaveis(roteiro, pastaAbs);
  return listarCenasSemImagem(roteiro, pastaAbs);
}
