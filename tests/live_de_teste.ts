// T61: a pasta de uma live montada à mão, para os testes das ferramentas que partem dela.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { copyFileSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import path from 'node:path';

export type LiveDeTeste = {
  raiz: string; // a raiz de dados (HS_RAIZ_DADOS)
  nome: string; // o nome da pasta em lives/
  pasta: string;
  original: string;
  ficha: Record<string, unknown>;
};

export const idDoArquivo = (arquivo: string) =>
  createHash('sha1').update(readFileSync(arquivo)).digest('hex').slice(0, 12);

/** O que a ficha guarda sobre o vídeo. Arquivo que o FFmpeg não abre sai com duração 0. */
function medir(arquivo: string) {
  const r = spawnSync('ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-of', 'json', arquivo], { encoding: 'utf-8' });
  const { streams = [], format } = JSON.parse(r.stdout || '{}');
  const video = streams.find((s: { codec_type: string; disposition?: { attached_pic?: number } }) =>
    s.codec_type === 'video' && !s.disposition?.attached_pic);
  const [quadros, segundos] = String(video?.avg_frame_rate ?? '').split('/').map(Number);
  return {
    duracao_s: Number(format?.duration) || 0,
    largura: video?.width ?? null,
    altura: video?.height ?? null,
    fps: video && segundos ? quadros / segundos : null,
  };
}

/** Cria lives/<nome>/ com o original e o live.json, como o `live-guardar` deixa. */
export function montarLive(
  raiz: string,
  origem: string,
  { nome = '2026-01-02_teste', ficha = {} }: { nome?: string; ficha?: Record<string, unknown> } = {},
): LiveDeTeste {
  const pasta = path.join(raiz, 'lives', nome);
  mkdirSync(pasta, { recursive: true });
  const original = path.join(pasta, `original${path.extname(origem).toLowerCase()}`);
  copyFileSync(origem, original);
  const completa = {
    versao: 1,
    id: idDoArquivo(original),
    original: path.basename(original),
    nome_de_origem: path.basename(origem),
    dono: 'teste',
    marca: null,
    tamanho_bytes: statSync(original).size,
    ...medir(original),
    ...ficha,
  };
  writeFileSync(path.join(pasta, 'live.json'), JSON.stringify(completa));
  assert.ok(pasta.startsWith(raiz + path.sep));
  return { raiz, nome, pasta, original, ficha: completa };
}
