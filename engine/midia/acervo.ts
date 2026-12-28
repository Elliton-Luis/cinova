import { createHash } from 'node:crypto';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { ARQ_INDICE_ASSETS, DIR_ASSETS, RAIZ_DADOS } from '../caminhos.ts';
import type { AssetProjeto } from '../contratos.ts';
import type { FichaDoAcervo } from './ficha_do_acervo.ts';
import { comTrava, repetirSeOcupado, trocarPorRenomeacao } from './trava_de_arquivo.ts';

export type ItemAcervo = {
  id: string;
  hash_sha1: string;
  tipo: 'imagem' | 'som' | 'musica';
  caminho_relativo: string; // relativo a RAIZ_DADOS (ex.: assets/imagens/bolsa_a1b2c3.jpg)
  origem: string;
  licenca: string;
  tags: string[];
  adicionado_em: string;
  ficha?: FichaDoAcervo;
};

export type IndiceAcervo = {
  versao: 1;
  itens: ItemAcervo[];
};

// O índice vai para o Git: nome e caminho de arquivo do usuário não entram nele.
const DO_USUARIO = /^(input[\\/]|usuario)/;

export function carregarIndiceAcervo(): IndiceAcervo {
  if (!existsSync(ARQ_INDICE_ASSETS)) {
    return { versao: 1, itens: [] };
  }
  // Índice que existe e não se lê nunca vale como vazio: a próxima gravação o apagaria.
  try {
    const lido = JSON.parse(repetirSeOcupado(() => readFileSync(ARQ_INDICE_ASSETS, 'utf-8'))) as IndiceAcervo;
    if (Array.isArray(lido?.itens)) return { versao: 1, itens: lido.itens };
  } catch {
    // A mensagem do JSON.parse cita o conteúdo: ela não sai daqui.
  }
  throw new Error(`O índice do acervo "${ARQ_INDICE_ASSETS}" existe e não se lê. Corrija o arquivo.`);
}

export function salvarIndiceAcervo(indice: IndiceAcervo): void {
  mkdirSync(path.dirname(ARQ_INDICE_ASSETS), { recursive: true });
  // A troca por renomeação nunca deixa o índice pela metade.
  trocarPorRenomeacao(ARQ_INDICE_ASSETS, JSON.stringify(indice, null, 2) + '\n');
}

function slugLimpo(texto: string): string {
  return (
    texto
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '_')
      .replace(/^_+|_+$/g, '')
      .slice(0, 36) || 'asset'
  );
}

export function buscarNoAcervoLocal(
  tipo: 'imagem' | 'som' | 'musica',
  consulta: string,
): ItemAcervo[] {
  const termos = consulta
    .toLowerCase()
    .split(/[^a-z0-9\u00C0-\u017F]+/i)
    .map((t) => t.trim())
    .filter((t) => t.length >= 2);
  if (!termos.length) return [];

  const indice = carregarIndiceAcervo();
  const pontuados = indice.itens
    .filter((item) => item.tipo === tipo && existsSync(path.join(RAIZ_DADOS, item.caminho_relativo)))
    .map((item) => {
      const alvo = `${item.id} ${item.tags.join(' ')} ${item.origem} ${item.caminho_relativo}`.toLowerCase();
      const pontos = termos.reduce((acc, t) => (alvo.includes(t) ? acc + 1 : acc), 0);
      return { item, pontos };
    })
    .filter((x) => x.pontos > 0)
    .sort((a, b) => b.pontos - a.pontos);

  return pontuados.map((p) => p.item);
}

// Promove um asset aprovado de um projeto para a biblioteca reutilizavel assets/ (com deduplicacao por SHA-1).
export function promoverAssetParaAcervo(
  pastaProjeto: string,
  asset: AssetProjeto,
): string | null {
  if (asset.tipo === 'audio_voz') return null;
  const origemAbs = path.join(pastaProjeto, asset.caminho_no_projeto);
  if (!existsSync(origemAbs)) return null;

  return comTrava(ARQ_INDICE_ASSETS, () => guardarNoAcervo(origemAbs, asset, asset.tipo as ItemAcervo['tipo']));
}

// Só com a trava do índice: lê, muda e grava.
function guardarNoAcervo(origemAbs: string, asset: AssetProjeto, tipo: ItemAcervo['tipo']): string {
  const doUsuario = DO_USUARIO.test(asset.origem);
  const bytes = readFileSync(origemAbs);
  const hash = createHash('sha1').update(bytes).digest('hex').slice(0, 12);
  const indice = carregarIndiceAcervo();

  const existente = doUsuario ? undefined : indice.itens.find(
    (i) => i.hash_sha1 === hash && existsSync(path.join(RAIZ_DADOS, i.caminho_relativo)),
  );
  if (existente) {
    if (asset.tags?.length) {
      existente.tags = [...new Set([...existente.tags, ...asset.tags])];
      salvarIndiceAcervo(indice);
    }
    return existente.caminho_relativo;
  }

  const subpasta = tipo === 'imagem' ? 'imagens' : tipo === 'musica' ? 'musicas' : 'sons';
  const ext = path.extname(origemAbs).toLowerCase() || '.bin';
  const baseSlug = slugLimpo(path.basename(origemAbs, ext));
  const nomeFinal = `${baseSlug}_${hash}${ext}`;
  const destinoAbs = path.join(DIR_ASSETS, subpasta, nomeFinal);
  mkdirSync(path.dirname(destinoAbs), { recursive: true });
  copyFileSync(origemAbs, destinoAbs);

  const relRaiz = path.relative(RAIZ_DADOS, destinoAbs).replace(/\\/g, '/');
  if (doUsuario) return relRaiz;
  indice.itens.push({
    id: `${subpasta}_${hash}`,
    hash_sha1: hash,
    tipo,
    caminho_relativo: relRaiz,
    origem: asset.origem,
    licenca: asset.licenca ?? 'Uso próprio / Livre',
    tags: asset.tags ?? [baseSlug],
    adicionado_em: new Date().toISOString(),
  });
  salvarIndiceAcervo(indice);
  return relRaiz;
}

export function listarMusicasDisponiveis(): { nome: string; caminho_relativo: string }[] {
  const res: { nome: string; caminho_relativo: string }[] = [];
  const exts = new Set(['.mp3', '.wav', '.ogg', '.m4a', '.flac']);

  const varrer = (dir: string, limite = 60) => {
    if (!existsSync(dir) || res.length >= limite) return;
    for (const d of readdirSync(dir, { withFileTypes: true })) {
      if (res.length >= limite) break;
      const p = path.join(dir, d.name);
      if (d.isDirectory()) varrer(p, limite);
      else if (exts.has(path.extname(d.name).toLowerCase())) {
        res.push({
          nome: d.name,
          caminho_relativo: path.relative(RAIZ_DADOS, p).replace(/\\/g, '/'),
        });
      }
    }
  };

  varrer(path.join(DIR_ASSETS, 'musicas'), 80);
  varrer(path.join(DIR_ASSETS, 'biblioteca/musicas'), 80);
  return res;
}
