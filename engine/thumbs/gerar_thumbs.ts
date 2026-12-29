import { copyFileSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { EstiloDeThumb } from '../../perfis/_base/thumbs/catalogo.ts';
import { DIR_ASSETS, DIR_FONTES, DIR_OUTPUT, RAIZ, RAIZ_DADOS } from '../caminhos.ts';
import { carregarManifestoPorId } from '../ciclo/orquestrador.ts';
import type { ManifestoProjeto, PerfilVideo } from '../contratos.ts';
import { localizarArquivoDoRoteiro } from '../midia/arquivo_do_roteiro.ts';
import { carregarPerfil } from '../perfis_loader.ts';
import { avisarSobreThumbs, NOME_DO_ARQUIVO } from './avisos_de_thumbs.ts';
import { montarFolha } from './folha.ts';
import { lerThumbs } from './ler_thumbs.ts';
import { renderizarThumbs, type ThumbParaGravar } from './render_thumbs.ts';
import { carregarSelosDoCanal, colarSeloNaThumb, type SeloDoCanal } from './selo_do_canal.ts';
import type { CoresDaThumb, DadosDaThumb, FontesDaThumb, OpcaoDeThumb } from './tipos.ts';
import { lerTexto, TOTAL_DE_OPCOES, validarThumbs } from './validar_thumbs.ts';

const PAPEL_VELHO = path.join(RAIZ, 'assets', 'papelaria', 'papel_velho.png');

export type ResultadoDasThumbs = { arquivos: string[]; folha: string; avisos: string[] };

type Pedido = { arquivo: string; saida: string; perfil: PerfilVideo; projeto?: ManifestoProjeto };

// No tema claro o destaque é a tinta principal; no escuro, o vermelho é o secundário.
function escolherCores({ tema, thumb }: PerfilVideo): CoresDaThumb {
  const vermelho = tema.eh_claro ? tema.destaque : (tema.destaque_secundario ?? tema.destaque);
  return {
    claro: tema.eh_claro ? tema.fundo : tema.texto,
    escuro: tema.eh_claro ? tema.texto : tema.fundo,
    forte: thumb?.cor_forte ?? tema.destaque,
    carimbo: thumb?.cor_do_carimbo ?? vermelho,
  };
}

const escolherFontes = ({ tema, thumb }: PerfilVideo): FontesDaThumb => ({
  forte: thumb?.fonte_forte ?? tema.fonte_numero,
  papel: thumb?.fonte_papel ?? tema.fonte_titulo,
});

function prepararPastaPublica(pub: string): void {
  mkdirSync(path.join(pub, 'fontes'), { recursive: true });
  for (const arquivo of readdirSync(DIR_FONTES).filter((a) => a.endsWith('.ttf'))) {
    copyFileSync(path.join(DIR_FONTES, arquivo), path.join(pub, 'fontes', arquivo));
  }
  copyFileSync(PAPEL_VELHO, path.join(pub, 'papel_velho.png'));
}

function prepararThumb(opcao: OpcaoDeThumb, pedido: Pedido, pub: string): DadosDaThumb {
  const origem = localizarArquivoDoRoteiro(lerTexto(opcao, 'imagem'), path.dirname(pedido.arquivo), 'imagem')!;
  const imagem = `obra_${opcao.numero}${path.extname(origem).toLowerCase()}`;
  copyFileSync(origem, path.join(pub, imagem));
  const logo = lerTexto(opcao, 'logo');
  if (logo) copyFileSync(path.join(DIR_ASSETS, 'logos', `${logo}.png`), path.join(pub, `logo_${logo}.png`));
  return {
    estilo: opcao.estilo as EstiloDeThumb,
    params: Object.fromEntries(Object.keys(opcao.params).map((c) => [c, lerTexto(opcao, c)])),
    imagem,
    ...(logo ? { logo: `logo_${logo}.png` } : {}),
    tema_claro: pedido.perfil.tema.eh_claro,
    cores: escolherCores(pedido.perfil),
    fontes: escolherFontes(pedido.perfil),
    ajustar_cor_forte: !pedido.perfil.thumb?.cor_forte,
  };
}

function lerArquivo(arquivo: string): string {
  try {
    return readFileSync(arquivo, 'utf-8');
  } catch {
    throw new Error(`Arquivo não encontrado: ${arquivo}`);
  }
}

// Só na pasta do projeto: com --saida a pasta é da pessoa.
function apagarThumbsSemOpcao(saida: string, opcoes: OpcaoDeThumb[]): void {
  for (let numero = 1; numero <= TOTAL_DE_OPCOES; numero++) {
    if (!opcoes.some((o) => o.numero === numero)) rmSync(path.join(saida, `thumb_${numero}.jpg`), { force: true });
  }
}

async function colarSelos(opcoes: OpcaoDeThumb[], saida: string, selos: SeloDoCanal[], pub: string): Promise<void> {
  if (!selos.length) return;
  for (const opcao of opcoes.filter((o) => lerTexto(o, 'selo') !== 'nao')) {
    const canto = lerTexto(opcao, 'lado') === 'direita' ? 'esquerda' : 'direita';
    const thumb = path.join(saida, `thumb_${opcao.numero}.jpg`);
    await colarSeloNaThumb(thumb, { numero: opcao.numero, canto }, selos, pub);
  }
}

async function gerar(pedido: Pedido): Promise<ResultadoDasThumbs> {
  const opcoes = lerThumbs(lerArquivo(pedido.arquivo)).sort((a, b) => a.numero - b.numero);
  const erros = validarThumbs(opcoes, pedido.perfil, path.dirname(pedido.arquivo));
  if (erros.length) throw new Error(erros.join('\n'));
  const avisos = avisarSobreThumbs(opcoes, pedido.projeto);
  const pub = mkdtempSync(path.join(tmpdir(), 'thumbs-'));
  try {
    const selos = await carregarSelosDoCanal(pub);
    prepararPastaPublica(pub);
    mkdirSync(pedido.saida, { recursive: true });
    const thumbs: ThumbParaGravar[] = opcoes.map((o) => ({
      dados: prepararThumb(o, pedido, pub),
      saida: path.join(pedido.saida, `thumb_${o.numero}.jpg`),
    }));
    await renderizarThumbs(thumbs, pub);
    await colarSelos(opcoes, pedido.saida, selos, pub);
    if (pedido.projeto) apagarThumbsSemOpcao(pedido.saida, opcoes);
    const arquivos = thumbs.map((t) => t.saida);
    const folha = path.join(pedido.saida, 'folha.jpg');
    await montarFolha(arquivos, folha);
    return { arquivos, folha, avisos };
  } finally {
    rmSync(pub, { recursive: true, force: true });
  }
}

export function gerarThumbsDoProjeto(idProjeto: string): Promise<ResultadoDasThumbs> {
  const projeto = carregarManifestoPorId(idProjeto);
  return gerar({
    arquivo: path.join(RAIZ_DADOS, projeto.caminhos.pasta_projeto, NOME_DO_ARQUIVO),
    saida: path.join(DIR_OUTPUT, projeto.perfil, `${projeto.id}_thumbs`),
    perfil: carregarPerfil(projeto.perfil),
    projeto,
  });
}

export function gerarThumbsDoArquivo(arquivo: string, saida: string, perfilId: string): Promise<ResultadoDasThumbs> {
  return gerar({ arquivo: path.resolve(arquivo), saida: path.resolve(saida), perfil: carregarPerfil(perfilId) });
}
