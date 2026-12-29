import { ESTILOS_DE_THUMB, type EstiloDeThumb } from '../../perfis/_base/thumbs/catalogo.ts';
import type { PerfilVideo } from '../contratos.ts';
import { localizarArquivoDoRoteiro } from '../midia/arquivo_do_roteiro.ts';
import { listarIdsDeLogos } from '../midia/logos.ts';
import type { OpcaoDeThumb } from './tipos.ts';

export const TOTAL_DE_OPCOES = 3;
const MAXIMO_DO_TEXTO = 24;
const MAXIMO_DO_CARIMBO = 12;

const entre = (valor: string, minimo: number, maximo: number): boolean =>
  valor.trim() !== '' && Number(valor) >= minimo && Number(valor) <= maximo;

const VALORES: Record<string, { aceitos: string; vale: (valor: string) => boolean }> = {
  foco: { aceitos: '"x,y", com x e y de 0 a 1', vale: (v) => v.split(',').length === 2 && v.split(',').every((n) => entre(n, 0, 1)) },
  zoom: { aceitos: 'de 1 a 3', vale: (v) => entre(v, 1, 3) },
  luz: { aceitos: 'de 0.5 a 2', vale: (v) => entre(v, 0.5, 2) },
  lado: { aceitos: 'esquerda ou direita', vale: (v) => v === 'esquerda' || v === 'direita' },
  negativo: { aceitos: 'cor', vale: (v) => v === 'cor' },
  recorte: { aceitos: 'sim ou nao', vale: (v) => v === 'sim' || v === 'nao' },
  selo: { aceitos: 'nao', vale: (v) => v === 'nao' },
};

export const lerTexto = (opcao: OpcaoDeThumb, chave: string): string =>
  opcao.params[chave] === undefined ? '' : String(opcao.params[chave]).trim();

export function listarEstilosDoPerfil(perfil: PerfilVideo): string[] {
  const todos = Object.keys(ESTILOS_DE_THUMB);
  const permitidos = perfil.thumb?.estilos;
  return permitidos?.length ? todos.filter((e) => permitidos.includes(e)) : todos;
}

function errosDosTextos(opcao: OpcaoDeThumb): string[] {
  const erros = ESTILOS_DE_THUMB[opcao.estilo as EstiloDeThumb].textos
    .filter((chave) => !lerTexto(opcao, chave))
    .map((chave) => `falta o texto ${chave}="..."`);
  const texto = lerTexto(opcao, 'texto').replaceAll(' / ', ' ');
  if (texto.length > MAXIMO_DO_TEXTO) erros.push(`texto tem ${texto.length} caracteres; o máximo é ${MAXIMO_DO_TEXTO}`);
  const carimbo = lerTexto(opcao, 'carimbo');
  if (carimbo.length > MAXIMO_DO_CARIMBO) erros.push(`carimbo tem ${carimbo.length} caracteres; o máximo é ${MAXIMO_DO_CARIMBO}`);
  return erros;
}

function errosDosValores(opcao: OpcaoDeThumb): string[] {
  return Object.entries(VALORES).flatMap(([chave, { aceitos, vale }]) => {
    const valor = lerTexto(opcao, chave);
    return !valor || vale(valor) ? [] : [`${chave}="${valor}" é inválido; use ${aceitos}`];
  });
}

function errosDaOpcao(opcao: OpcaoDeThumb, perfil: PerfilVideo, pasta: string): string[] {
  const disponiveis = listarEstilosDoPerfil(perfil);
  if (!disponiveis.includes(opcao.estilo)) {
    return [`estilo "${opcao.estilo}" não existe no perfil "${perfil.id}". Disponíveis: ${disponiveis.join(', ')}`];
  }
  const erros = [...errosDosTextos(opcao), ...errosDosValores(opcao)];
  const imagem = lerTexto(opcao, 'imagem');
  if (!imagem) erros.push('falta imagem="..."');
  else if (!localizarArquivoDoRoteiro(imagem, pasta, 'imagem')) {
    erros.push(`a imagem "${imagem}" não existe na pasta do projeto nem em assets/`);
  }
  const logo = lerTexto(opcao, 'logo');
  if (logo && !listarIdsDeLogos().includes(logo)) erros.push(`o logo "${logo}" não existe em assets/logos/`);
  return erros;
}

function errosDaNumeracao(opcoes: OpcaoDeThumb[]): string[] {
  if (!opcoes.length) return ['thumbs.txt sem opção: escreva "== 1 <estilo> | ..."'];
  return opcoes.flatMap(({ numero }, i) => {
    if (numero < 1 || numero > TOTAL_DE_OPCOES) return [`opção ${numero}: use os números de 1 a ${TOTAL_DE_OPCOES}`];
    return opcoes.findIndex((o) => o.numero === numero) < i ? [`opção ${numero}: número repetido`] : [];
  });
}

export function validarThumbs(opcoes: OpcaoDeThumb[], perfil: PerfilVideo, pasta: string): string[] {
  const porOpcao = opcoes.flatMap((o) => errosDaOpcao(o, perfil, pasta).map((e) => `opção ${o.numero}: ${e}`));
  return [...errosDaNumeracao(opcoes), ...porOpcao];
}
