// Um quadro no Remotion de verdade com a lista de textos, letras e caixas, em pontos da composição.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before } from 'node:test';
import { fileURLToPath } from 'node:url';
// Importado aqui, antes de qualquer dublê: o apoio desenha com o Remotion de verdade.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { tolerarCacheDisputado } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';
import { escolherGl } from '../engine/ambiente/video.ts';
import { montarTimelineProjeto } from '../engine/audio/timeline.ts';
import type { FalaTimeline, TimelineProjeto } from '../engine/contratos.ts';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { lerPixels } from './quadro_de_teste.ts';
import { servir, type Interferir } from './servidor_de_teste.ts';

export type Caixa = { x: number; y: number; l: number; a: number };
export type Texto = { texto: string; letra: number; opacidade: number; cor: string; caixas: Caixa[] };
export type Tela = { textos: Texto[]; imagens: Caixa[]; rgb: Buffer; largura: number; altura: number; refazer: () => Promise<Tela> };

const chromiumOptions = { gl: escolherGl() };
const ESCALA = 0.25;
let serveUrl = '';
/** Defeito a provocar nos pedidos do navegador, para o teste que prova a espera do auditor. */
export const defeitos: { atual?: Interferir } = {};
let servidor: Awaited<ReturnType<typeof servir>>;
let pacote = '';
// A composição não muda entre quadros da mesma linha do tempo: escolher uma vez evita uma página por quadro.
const composicoes = new WeakMap<TimelineProjeto, Map<string, Awaited<ReturnType<typeof selectComposition>>>>();
let navegador: Awaited<ReturnType<typeof openBrowser>>;

export const PROPORCOES = [['16:9', 1920, 1080], ['9:16', 1080, 1920]] as const;

/** Linha do tempo de um roteiro do ensaio. `cenas` são as linhas depois do cabeçalho. */
export function roteiroEmTela(cenas: string, formato = '16:9', falas: FalaTimeline[] = []): TimelineProjeto {
  const roteiro = interpretarRoteiro(`titulo: Tela\nperfil: ensaio_escuro\nformato: ${formato}\nfilme_antigo: 0\n${cenas}\n`);
  const tl = montarTimelineProjeto(roteiro, carregarPerfil('ensaio_escuro'), { modo: 'sem_voz' }, (s) => s);
  return { ...tl, sons: [], falas };
}

export async function tela(timeline: TimelineProjeto, frame: number, semTexto = false, legenda = false): Promise<Tela> {
  const inputProps = { timeline, semAudio: true, exibirLegendaReact: legenda, semTexto };
  let medida = '';
  const comum = { serveUrl, inputProps, chromiumOptions, puppeteerInstance: navegador, timeoutInMilliseconds: 120_000 };
  const feitas = composicoes.get(timeline) ?? new Map();
  composicoes.set(timeline, feitas);
  const chave = `${semTexto} ${legenda}`;
  const composition = feitas.get(chave) ?? await esperarPasso('escolher a composição', selectComposition({ ...comum, id: 'auditoria' }));
  feitas.set(chave, composition);
  const { buffer } = await esperarPasso('renderizar o quadro', renderStill({
    ...comum, composition, frame, scale: ESCALA, imageFormat: 'png',
    onBrowserLog: (log) => { if (log.text.startsWith('AUDITORIA ')) medida = log.text.slice(10); },
  }));
  assert.ok(buffer && medida, 'o auditor não respondeu');
  const { textos, imagens } = JSON.parse(medida);
  const [largura, altura] = [timeline.formato.largura * ESCALA, timeline.formato.altura * ESCALA];
  const refazer = () => tela(timeline, frame, semTexto, legenda);
  return { textos, imagens, rgb: lerPixels(buffer), largura, altura, refazer };
}

/** Os textos juntos, em minúsculas, para procurar palavras mesmo quando cada uma tem o seu elemento. */
export const junto = (t: Tela): string => t.textos.map((x) => x.texto).join(' ').toLowerCase().replace(/\s+/g, ' ');

// Imagens lisas, para o teste saber a cor original da obra.
const IMAGENS: [string, string, string][] = [
  ['vermelho', 'ff0000', '1200x1000'], ['azul', '0000ff', '1200x1000'], ['claro', 'f0f0f0', '1600x900'], ['cinza', '606060', '1600x900'],
  ['branco', 'ffffff', '1600x900'], ['medio', 'a0a0a0', '1600x900'],
];

function gravarImagens(pasta: string): void {
  for (const [nome, cor, tamanho] of IMAGENS) {
    ffmpeg(['-f', 'lavfi', '-i', `color=0x${cor}:s=${tamanho}`, '-frames:v', '1', path.join(pasta, `${nome}.png`)]);
  }
  // Gravura: quase toda branca, com traços pretos.
  ffmpeg(['-f', 'lavfi', '-i', 'color=white:s=1600x900', '-vf', 'drawgrid=w=160:h=150:t=8:color=black',
    '-frames:v', '1', path.join(pasta, 'gravura.png')]);
  const fontes = ['ff0000', '00c800', '0000ff', 'ffff00']
    .flatMap((cor) => ['-f', 'lavfi', '-i', `color=0x${cor}:s=800x450`]);
  ffmpeg([...fontes, '-filter_complex', '[0][1]hstack[a];[2][3]hstack[b];[a][b]vstack',
    '-frames:v', '1', path.join(pasta, 'quadrantes.png')]);
}

const pedidosDeImagem: ((pasta: string) => void)[] = [];
let registrada = false;
let gravadas = false;

/** Pode ser chamada mais de uma vez no arquivo: há um navegador e um servidor só, com as imagens de todas as chamadas. */
export function prepararAuditoria(outrasImagens?: (pasta: string) => void): void {
  if (outrasImagens) {
    assert.ok(!gravadas, 'imagens pedidas depois de as outras serem gravadas: chame prepararAuditoria no topo do arquivo');
    pedidosDeImagem.push(outrasImagens);
  }
  // Um 2º `before` trocaria o navegador, e o 1º nunca fecharia: o processo não terminaria.
  if (registrada) return;
  registrada = true;
  before(async () => {
    // O `before` do topo do arquivo começa já na chamada: espere as outras chamadas pedirem as imagens delas.
    await new Promise(setImmediate);
    const intermediarios = path.join(PASTA_DADOS_TESTE, 'auditoria');
    mkdirSync(intermediarios, { recursive: true });
    const base = roteiroEmTela('== c1 ensaio_frase | 3s | texto="Base"');
    const publicDir = prepararPublicDirProjeto(base, PASTA_DADOS_TESTE, intermediarios);
    gravarImagens(publicDir);
    for (const gravar of pedidosDeImagem) gravar(publicDir);
    gravadas = true;
    const entryPoint = fileURLToPath(new URL('./auditoria/entrada.tsx', import.meta.url));
    pacote = await esperarPasso('empacotar os arquivos do vídeo', bundle({ entryPoint, publicDir, webpackOverride: tolerarCacheDisputado }));
    servidor = await servir(pacote, (nome) => defeitos.atual?.(nome));
    serveUrl = servidor.url;
    navegador = await esperarPasso('abrir o navegador', openBrowser('chrome', { chromiumOptions, browserExecutable: process.env.HS_CHROME || undefined }));
  });
  after(async () => {
    await navegador?.close({ silent: true });
    await servidor?.fechar();
    if (pacote) rmSync(pacote, { recursive: true, force: true });
  });
}
