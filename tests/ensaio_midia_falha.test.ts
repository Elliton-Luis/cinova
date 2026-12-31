// Um arquivo que o navegador não recebe não pode virar um quadro sem ele e sem erro. Com render.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { mkdirSync, rmSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
// Importado aqui, antes de qualquer dublê: o apoio desenha com o Remotion de verdade.
import { bundle } from '@remotion/bundler';
import { openBrowser, renderStill, selectComposition } from '@remotion/renderer';
import { tolerarCacheDisputado } from '../engine/render/empacotar.ts';
import { esperarPasso } from '../engine/render/passos_do_render.ts';
import { escolherGl } from '../engine/ambiente/video.ts';
import { DIR_ENGINE } from '../engine/caminhos.ts';
import { prepararPublicDirProjeto } from '../engine/render/pasta_publica.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { lerPixels, linhaDoTempo } from './quadro_de_teste.ts';
import { servir, type Interferir } from './servidor_de_teste.ts';

const chromiumOptions = { gl: escolherGl() };
let pacote = '';
let navegador: Awaited<ReturnType<typeof openBrowser>>;

const ENSAIO = linhaDoTempo('ensaio_imagem | 3s | imagem="vermelho.png" modo=cheia movimento=nenhum chapeu="Rótulo"');
const DOC = linhaDoTempo('doc_foto_cheia | 3s | imagem="vermelho.png"', [], 'documentario_escuro');

before(async () => {
  const intermediarios = path.join(PASTA_DADOS_TESTE, 'falha');
  mkdirSync(intermediarios, { recursive: true });
  const publicDir = prepararPublicDirProjeto(ENSAIO, PASTA_DADOS_TESTE, intermediarios);
  ffmpeg(['-f', 'lavfi', '-i', 'color=0xff0000:s=1200x1000', '-frames:v', '1', path.join(publicDir, 'vermelho.png')]);
  pacote = await esperarPasso('empacotar os arquivos do vídeo', bundle({ entryPoint: path.join(DIR_ENGINE, 'video/entrada_render.tsx'), publicDir, webpackOverride: tolerarCacheDisputado }));
  navegador = await esperarPasso('abrir o navegador', openBrowser('chrome', { chromiumOptions, browserExecutable: process.env.HS_CHROME || undefined }));
});
after(async () => {
  await navegador?.close({ silent: true });
  if (pacote) rmSync(pacote, { recursive: true, force: true });
});

/** Parte vermelha do último quadro, ou o erro do render. Um servidor novo por chamada: nada vem do cache. */
async function desenhar(timeline: typeof ENSAIO, interferir: Interferir): Promise<{ vermelho?: number; erro?: string; pedidos: number }> {
  let pedidos = 0;
  const servidor = await servir(pacote, (nome) => {
    const defeito = interferir(nome);
    if (defeito !== undefined) pedidos++;
    return defeito;
  });
  const comum = {
    serveUrl: servidor.url, inputProps: { timeline, semAudio: true, exibirLegendaReact: false }, chromiumOptions,
    puppeteerInstance: navegador, timeoutInMilliseconds: 30_000,
  };
  try {
    const composition = await esperarPasso('escolher a composição', selectComposition({ ...comum, id: 'projeto2d' }));
    const { buffer } = await esperarPasso('renderizar o quadro', renderStill({ ...comum, composition, frame: timeline.duracao - 1, scale: 0.25, imageFormat: 'png' }));
    const rgb = lerPixels(buffer!);
    let n = 0;
    for (let i = 0; i < rgb.length; i += 3) n += Number(rgb[i] > 100 && rgb[i + 1] < 60 && rgb[i + 2] < 60);
    return { vermelho: n / (rgb.length / 3), pedidos };
  } catch (e) {
    return { erro: String((e as Error).message ?? e), pedidos };
  } finally {
    await servidor.fechar();
  }
}

/** O erro para o render diz, em português, o arquivo e a cena. */
function conferirErro(erro: string, arquivo: RegExp): void {
  const inicio = erro.slice(0, 400);
  assert.match(erro, arquivo, `o erro não diz o arquivo: ${inicio}`);
  assert.match(erro, /cena\W{0,4}c1\b/i, `o erro não diz a cena: ${inicio}`);
  assert.match(erro, /não |falt|falh/i, `o erro não está em português: ${inicio}`);
}

const daImagem = (defeito: 'derrubar' | number) => (nome: string) => (nome.endsWith('vermelho.png') ? defeito : undefined);

for (const [perfil, timeline] of [['ensaio_escuro', ENSAIO], ['documentario_escuro', DOC]] as const) {
  test(`${perfil}: o render espera a imagem atrasada`, async () => {
    const r = await desenhar(timeline, daImagem(4000));
    assert.ok(r.pedidos > 0, 'a imagem não foi pedida');
    assert.ok((r.vermelho ?? 0) > 0.3, JSON.stringify(r));
  });

  test(`${perfil}: imagem que nunca chega derruba o render, nunca um quadro sem ela`, async () => {
    const r = await desenhar(timeline, daImagem('derrubar'));
    assert.ok(r.pedidos > 0, 'a imagem não foi pedida');
    assert.ok(r.erro, `gravou o quadro sem erro, com ${(r.vermelho! * 100).toFixed(0)} % de vermelho`);
    conferirErro(r.erro, /vermelho\.png/);
  });

  for (const vezes of [1, 2]) {
    test(`${perfil}: imagem que falha ${vezes} vez(es) e depois chega aparece no quadro`, async () => {
      let vez = 0;
      const r = await desenhar(timeline, (nome) => (nome.endsWith('vermelho.png') && vez++ < vezes ? 'ausente' : undefined));
      assert.ok(r.pedidos > 0, 'a imagem não foi pedida');
      assert.ok((r.vermelho ?? 0) > 0.3, `sem a imagem: ${JSON.stringify(r).slice(0, 300)}`);
    });
  }
}

test('ensaio_escuro: fonte que nunca chega derruba o render, nunca um quadro com outra letra', async () => {
  const r = await desenhar(ENSAIO, (nome) => (nome.endsWith('.ttf') ? 'derrubar' : undefined));
  assert.ok(r.pedidos > 0, 'nenhuma fonte foi pedida');
  assert.ok(r.erro, 'gravou o quadro sem erro e sem as fontes');
  conferirErro(r.erro, /\.ttf/);
});

test('a cena sem imagem no roteiro continua a renderizar sem erro, nos dois perfis', async () => {
  const semImagem = [
    linhaDoTempo('ensaio_imagem | 3s | chapeu="Rótulo"'),
    linhaDoTempo('ensaio_frase | 3s | texto="Só a frase"'),
    linhaDoTempo('doc_foto_cheia | 3s | legenda="Sem foto"', [], 'documentario_escuro'),
  ];
  for (const timeline of semImagem) {
    const r = await desenhar(timeline, () => undefined);
    assert.equal(r.erro, undefined);
  }
});
