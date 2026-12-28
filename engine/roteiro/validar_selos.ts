// Erros e avisos dos selos de um roteiro.
import type { CenaRoteiro, PerfilVideo, RoteiroParsed, SeloCena } from '../contratos.ts';
import { localizarImagemDoProjeto } from '../midia/imagens_das_cenas.ts';
import { listarIdsDeLogos, planejarSelosDoRoteiro } from '../midia/logos.ts';
import { dividirPalavras } from './palavras.ts';
import { LUGARES_DO_SELO, SELOS_POR_CENA } from './selos.ts';
import { quadroMandado } from './tempo_dos_elementos.ts';

const SUGESTOES = 3;

function distancia(a: string, b: string): number {
  let anterior = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const linha = [i];
    for (let j = 1; j <= b.length; j++) {
      linha[j] = Math.min(anterior[j] + 1, linha[j - 1] + 1, anterior[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    }
    anterior = linha;
  }
  return anterior[b.length];
}

function listarParecidos(pedido: string, ids: string[]): string[] {
  const limite = Math.max(2, Math.floor(pedido.length / 3));
  return ids
    .map((id) => ({ id, d: id.includes(pedido) || (id.length > 2 && pedido.includes(id)) ? 1 : distancia(pedido, id) }))
    .filter((c) => c.d <= limite)
    .sort((a, b) => a.d - b.d)
    .slice(0, SUGESTOES)
    .map((c) => c.id);
}

// Sem a pasta do projeto, só dá para recusar o caminho que sai dela.
function imagemExiste(imagem: string, pastaProjeto?: string): boolean {
  if (pastaProjeto) return localizarImagemDoProjeto(imagem, pastaProjeto) !== null;
  return !/^([\\/]|[a-z]+:)/i.test(imagem) && !imagem.split(/[\\/]/).includes('..');
}

function listarErrosDoSelo(selo: SeloCena, logos: string[], pastaProjeto?: string): string[] {
  const erros: string[] = [];
  if (!selo.imagem === !selo.logo) erros.push('@ selo pede imagem="..." ou logo=..., um dos dois.');
  if (selo.imagem && !imagemExiste(selo.imagem, pastaProjeto)) erros.push(`a imagem do selo não existe: "${selo.imagem}".`);
  if (selo.logo && !logos.includes(selo.logo)) {
    const parecidos = listarParecidos(selo.logo, logos);
    erros.push(`o logo "${selo.logo}" não existe.${parecidos.length ? ` Parecidos: ${parecidos.join(', ')}.` : ''}`);
  }
  if (selo.lugar && !(LUGARES_DO_SELO as readonly string[]).includes(selo.lugar)) {
    erros.push(`o lugar "${selo.lugar}" do selo não existe. Use: ${LUGARES_DO_SELO.join(', ')}.`);
  }
  return erros;
}

function listarAvisosDePalavra(cena: CenaRoteiro): string[] {
  const palavras = cena.falas.flatMap((f) => dividirPalavras(f.texto)).map((texto) => ({ texto, inicio: 0, fim: 0 }));
  return (cena.selos ?? [])
    .flatMap((s) => [s.quando, s.ate])
    .filter((pedida): pedida is string => Boolean(pedida) && quadroMandado(pedida, palavras) === null)
    .map((pedida) => `Cena "${cena.id}": a fala não tem a palavra "${pedida}" do selo.`);
}

export function validarSelos(roteiro: RoteiroParsed, perfil: PerfilVideo, pastaProjeto?: string): { erros: string[]; avisos: string[] } {
  const logos = listarIdsDeLogos();
  const erros = roteiro.cenas.flatMap((cena) => {
    const selos = cena.selos ?? [];
    const daCena = selos.flatMap((s) => listarErrosDoSelo(s, logos, pastaProjeto));
    if (selos.length > SELOS_POR_CENA) daCena.push(`no máximo ${SELOS_POR_CENA} selos por cena (há ${selos.length}).`);
    return daCena.map((erro) => `Cena "${cena.id}": ${erro}`);
  });
  const avisos = [...roteiro.cenas.flatMap(listarAvisosDePalavra), ...planejarSelosDoRoteiro(roteiro, perfil).avisos];
  return { erros, avisos };
}
