// T59 e T61: entrada, erros, máscara, camadas e a pasta de saída de `corte-montar`, pelo comando real.
import {
  achar, assertPerto, branco, cli, colorido, cortar, cortarComSucesso, escreverPalavras, ferramenta, gravar, lerQuadros,
  listarCortes, midia, montarVideo, NOME_DAS_PALAVRAS, novaPasta, palavra, pixel, temAviso, type Cor, type Gravacao, type Quadro, type Regiao, type Video,
} from './corte_de_teste.ts';
import assert from 'node:assert/strict';
import {
  copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync, rmSync, statSync,
  symlinkSync, unlinkSync, writeFileSync,
} from 'node:fs';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { rodarFfmpeg } from '../engine/corte/rodar_ffmpeg.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const PUBLICAR_CORTE = pathToFileURL(path.resolve(import.meta.dirname, '../engine/corte/publicar_corte.ts')).href;

// Um processo que carrega tudo, avisa, espera o instante combinado e publica 5 cortes com um `gravar` falso.
const PUBLICADOR = `
  import { writeFileSync } from 'node:fs';
  const [modulo, live, nome] = process.argv.slice(1);
  const { publicarCorte } = await import(modulo);
  process.stdout.write('pronto');
  let instante = '';
  for await (const parte of process.stdin) instante += parte;
  while (Date.now() < Number(instante));
  for (let i = 0; i < 5; i++) {
    await publicarCorte(live, nome + ' corte ' + i, async (parcial) => { writeFileSync(parcial, 'video'); return {}; });
  }
`;

const curto: Video = { duracao: 3, sons: [[1, 1.5, 0.3]] };
const falas = [palavra('OI', 0.8, 1.6)];
/** Vídeos em qualquer lugar da raiz de dados, fora o original. */
const videos = (dados: string) => readdirSync(dados, { recursive: true }).map(String)
  .filter((n) => path.basename(n) === 'video.mp4' || n.includes('.parcial'));

/** `marcas/<marca>/<nome>` na raiz de dados. */
function porMascara(dados: string, marca: string, nome: string, caixas: number[][], extras = {}): string {
  mkdirSync(path.join(dados, 'marcas', marca), { recursive: true });
  return montarMascara(path.join(dados, 'marcas', marca, nome), caixas, extras);
}

async function assertRecusa(gravacao: Gravacao, codigo: string, titulo = 'OI', extras: string[] = []) {
  const r = await cortar(gravacao, titulo, extras);
  assert.equal(r.ok, false, JSON.stringify(r));
  assert.deepEqual(r.erros.map((e: { codigo: string }) => e.codigo), [codigo], JSON.stringify(r.erros));
  assert.notEqual(r.codigo, 0);
  assert.deepEqual(videos(gravacao.dados), [], 'o erro deixou vídeo');
  assert.deepEqual(listarCortes(gravacao.live), [], 'o erro deixou pasta de corte');
}

/** PNG de 1080×1920 transparente, com retângulos verdes em [x, y, largura, altura]. */
function montarMascara(destino: string, caixas: number[][], extras: { tamanho?: string; paleta?: boolean } = {}): string {
  const { tamanho = '1080x1920', paleta = false } = extras;
  const pintar = caixas.map(([x, y, w, h]) => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=0x00FF00@1:t=fill:replace=1`);
  const filtros = ['format=rgba', ...pintar,
    ...(paleta ? ['split[a][b];[a]palettegen=reserve_transparent=1[p];[b][p]paletteuse'] : [])].join(',');
  ffmpeg(['-f', 'lavfi', '-i', `color=c=black@0.0:s=${tamanho}:d=0.04,format=rgba`, '-vf', filtros, '-frames:v', '1', destino]);
  return destino;
}

describe('T59 recusas de entrada', () => {
  let base: Gravacao;
  before(async () => {
    base = await gravar(montarVideo('curto.mp4', curto), falas);
  });
  const com = (palavras: string): Gravacao => ({ ...base, palavras });
  const conteudo = () => readFileSync(base.palavras);

  test('entrada: palavras e titulo sao obrigatorios, e os dois faltam juntos', async () => {
    const r = await ferramenta(base.dados, ['corte-montar']);

    assert.equal(r.codigo, 2);
    assert.deepEqual(r.erros.map((e: { codigo: string }) => e.codigo), ['parametro_faltando', 'parametro_faltando']);
  });

  test('entrada: o catalogo descreve corte-montar', async () => {
    const r = await cli(base.dados, ['ferramentas', '--nome=corte-montar', '--json']);

    assert.equal(r.codigo, 0, r.stdout);
    for (const nome of ['palavras', 'titulo', 'de_s', 'ate_s', 'mascara']) assert.ok(r.stdout.includes(`"${nome}"`), nome);
  });

  test('T61 item 11: palavras so vale como lives/<pasta>/transcricao/palavras_<12 hex>.json', async () => {
    mkdirSync(path.join(base.live, 'som'), { recursive: true });
    const fora = [
      path.join(base.dados, NOME_DAS_PALAVRAS),
      path.join(base.live, NOME_DAS_PALAVRAS),
      path.join(base.live, 'som', NOME_DAS_PALAVRAS),
      ...['palavras.json', 'palavras_0123456789a.json', 'palavras_0123456789abc.json', 'palavras_0123456789zz.json']
        .map((nome) => path.join(base.transcricao, nome)),
    ];
    fora.forEach((arquivo) => writeFileSync(arquivo, conteudo()));

    for (const arquivo of [...fora, path.join(base.live, 'live.json')]) {
      await assertRecusa(com(arquivo), 'palavras_invalidas');
    }
  });

  test('T61 item 11: vale o caminho real, e um atalho para fora de lives/ e recusado', async () => {
    const fora = novaPasta('fora_');
    cpSync(base.live, fora, { recursive: true });
    const atalho = path.join(base.dados, 'lives', 'atalho');
    symlinkSync(fora, atalho, 'junction');

    await assertRecusa(com(path.join(atalho, 'transcricao', NOME_DAS_PALAVRAS)), 'palavras_invalidas');
  });

  test('T61 item 6: original com caminho no live.json da live_invalida', async () => {
    for (const original of ['../original.mp4', 'som/original.mp4', 'som\\original.mp4', '..']) {
      const gravacao = await gravar(midia('curto.mp4'), falas);
      const ficha = path.join(gravacao.live, 'live.json');
      writeFileSync(ficha, JSON.stringify({ ...JSON.parse(readFileSync(ficha, 'utf-8')), original }));

      await assertRecusa(gravacao, 'live_invalida');
    }
  });

  test('T61 item 6: marca do live.json so aceita a-z, 0-9 e _', async () => {
    const gravacao = await gravar(midia('curto.mp4'), falas, [], { marca: '../fora' });
    mkdirSync(path.join(gravacao.dados, 'fora'));
    montarMascara(path.join(gravacao.dados, 'fora', 'mascara.png'), [[0, 0, 100, 100]]);

    const r = await cortar(gravacao);

    assert.equal(r.ok, false, JSON.stringify(r));
    assert.deepEqual(listarCortes(gravacao.live), []);
  });

  test('entrada: titulo com mais de um | e recusado', async () => {
    await assertRecusa(base, 'valor_invalido', 'UM|DOIS|TRES');
  });

  test('entrada: titulo com 41 letras e recusado', async () => {
    await assertRecusa(base, 'valor_invalido', `${'A'.repeat(20)}|${'A'.repeat(21)}`);
  });

  test('comp. 11: linha de titulo que pede menos de 80 px da titulo_longo', async () => {
    await assertRecusa(base, 'titulo_longo', 'A'.repeat(27));
    await assertRecusa(base, 'titulo_longo', `OI|${'A'.repeat(27)}`);
  });

  test('comp. 1: trecho fora do original ou invertido da trecho_invalido', async () => {
    for (const extras of [['--ate_s=3.5'], ['--de_s=3'], ['--de_s=2', '--ate_s=1']]) {
      await assertRecusa(base, 'trecho_invalido', 'OI', extras);
    }
  });

  test('comp. 1: mais de 180 s de saida da trecho_invalido', async () => {
    const original = midia('enorme.mkv');
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=black:s=32x32:r=1:d=183', '-f', 'lavfi', '-i', 'aevalsrc=0:s=8000:d=183',
      '-c:v', 'mpeg4', '-c:a', 'pcm_s16le', original]);
    const palavras = Array.from({ length: 366 }, (_, i) => palavra('oi', i * 0.5, i * 0.5 + 0.3));

    await assertRecusa(await gravar(original, palavras), 'trecho_invalido');
  });

  test('comp. 18: sem nenhuma palavra da sem_palavras', async () => {
    await assertRecusa(await gravar(midia('curto.mp4'), []), 'sem_palavras');
  });

  test('comp. 18: original que sumiu ou mudou de tamanho da original_sumiu', async () => {
    const gravacao = await gravar(midia('curto.mp4'), falas);
    writeFileSync(gravacao.original, Buffer.concat([readFileSync(gravacao.original), Buffer.from('mais')]));

    await assertRecusa(gravacao, 'original_sumiu');
    unlinkSync(gravacao.original);
    await assertRecusa(gravacao, 'original_sumiu');
  });

  test('comp. 18: original so com som da sem_imagem', async () => {
    const audio = midia('so_som.wav');
    ffmpeg(['-f', 'lavfi', '-i', 'sine=d=3', audio]);

    await assertRecusa(await gravar(audio, falas), 'sem_imagem');
  });

  test('comp. 18: video smpte2084 ou arib-std-b67 da video_hdr', async () => {
    for (const curva of ['smpte2084', 'arib-std-b67']) {
      const original = montarVideo(`${curva}.mp4`, { ...curto, filtro: `setparams=color_trc=${curva}` });

      await assertRecusa(await gravar(original, falas), 'video_hdr');
    }
  });

  test('comp. 16 e T61 item 11: falha no meio nao deixa video, pasta de corte nem pasta temporaria', async () => {
    const gravacao = await gravar(midia('curto.mp4'), falas);
    writeFileSync(gravacao.original, Buffer.alloc(statSync(gravacao.original).size));
    const temporaria = mkdtempSync(path.join(gravacao.dados, 'temporaria_'));

    const r = await cortar(gravacao, 'OI', [], { TEMP: temporaria, TMP: temporaria, TMPDIR: temporaria });

    assert.equal(r.ok, false, JSON.stringify(r));
    assert.deepEqual(videos(gravacao.dados), []);
    assert.deepEqual(listarCortes(gravacao.live), []);
    assert.deepEqual(readdirSync(temporaria), []);
  });

  test('comp. 14: mascara que nao e PNG de 1080x1920 da mascara_invalida', async () => {
    const gravacao = await gravar(midia('curto.mp4'), falas, [], { marca: 'canal' });
    const pasta = path.join(gravacao.dados, 'marcas', 'canal');
    mkdirSync(pasta, { recursive: true });
    ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=1080x1920', '-frames:v', '1', path.join(pasta, 'foto.jpg')]);
    copyFileSync(path.join(pasta, 'foto.jpg'), path.join(pasta, 'disfarcada.png'));
    porMascara(gravacao.dados, 'canal', 'pequena.png', [[0, 0, 10, 10]], { tamanho: '540x960' });

    for (const mascara of ['foto.jpg', 'disfarcada.png', 'pequena.png']) {
      await assertRecusa(gravacao, 'mascara_invalida', 'OI', [`--mascara=${mascara}`]);
    }
  });
});

// ---------------------------------------------------------------- camadas

const FAIXAS = (largura: number) => `drawbox=x=0:y=0:w=12:h=ih:c=red:t=fill,drawbox=x=${largura - 12}:y=0:w=12:h=ih:c=blue:t=fill`;
const cinza = (tamanho: string, filtro = ''): Video => ({
  tamanho, duracao: 2, cor: '0x808080', sons: [[0.5, 1.5, 0.3]], filtro,
});
const luz = (q: Quadro, x: number, y: number) => pixel(q, x, y).reduce((a, b) => a + b, 0) / 3;
const verde = ([r, g, b]: Cor) => g > 200 && r < 80 && b < 80;
const vermelho = ([r, g, b]: Cor) => r > 180 && g < 80 && b < 80;
const azul = ([r, g, b]: Cor) => b > 180 && r < 80 && g < 80;

// Regiões em 270×480 (um quarto): título, meio do vídeo, legenda e rodapé.
const TITULO: Regiao = [20, 85, 250, 115];
const LEGENDA: Regiao = [20, 332, 250, 373];
const MASCARA = [[60, 340, 960, 120], [500, 1000, 80, 40], [60, 1300, 960, 220], [100, 1700, 200, 100]];

describe('T59 o que aparece', () => {
  const FORMATOS: [string, string, number, number][] = [
    ['deitado', '320x180', 164, 316],
    ['quadrado', '240x240', 105, 375],
    ['em pe', '180x320', 0, 480],
  ];

  for (const [nome, tamanho, topo, base] of FORMATOS) {
    test(`comp. 7 a 10 e 14: video ${nome} com fundo, mascara, titulo e legenda`, async () => {
      const largura = Number(tamanho.split('x')[0]);
      const gravacao = await gravar(montarVideo(`${largura}.mp4`, cinza(tamanho, FAIXAS(largura))), falas, [], { marca: 'canal' });
      porMascara(gravacao.dados, 'canal', 'outra.png', MASCARA);

      const saida = await cortarComSucesso(gravacao, 'OI', ['--mascara=outra.png']);

      const quadros = lerQuadros(saida.video);
      const [primeiro, meio, ultimo] = [quadros[0]!, quadros[Math.floor(quadros.length / 2)]!, quadros.at(-1)!];
      assert.ok(!temAviso(saida, 'sem_mascara'));
      // o original inteiro na tela: as duas faixas das bordas aparecem
      assert.ok(vermelho(pixel(meio, 1, 200)), `borda esquerda ${pixel(meio, 1, 200)}`);
      assert.ok(azul(pixel(meio, 268, 200)), `borda direita ${pixel(meio, 268, 200)}`);
      assertPerto(luz(meio, 135, 200), 128, 14, 'brilho do vídeo');
      if (topo > 0) {
        assert.ok(vermelho(pixel(meio, 1, topo + 4)) && vermelho(pixel(meio, 1, base - 4)), 'o vídeo não cabe inteiro');
        for (const y of [topo - 8, base + 8]) {
          // x=10 fica fora da máscara do título
          assert.ok(luz(meio, 10, y) < luz(meio, 135, 200) - 8, `fundo em ${y} não está mais escuro`);
          assert.ok(luz(meio, 10, y) > 30, `fundo em ${y} está preto`);
        }
      }
      for (const quadro of [primeiro, meio, ultimo]) {
        assert.ok(verde(pixel(quadro, 135, 255)), 'máscara abaixo do vídeo');
        assert.ok(verde(pixel(quadro, 50, 437)), 'máscara no rodapé');
        assert.ok(achar(quadro, TITULO, branco).length > 30, 'título sumiu ou ficou sob a máscara');
      }
      assert.equal(achar(primeiro, LEGENDA, (c) => branco(c) || (colorido(c) && !verde(c))).length, 0, 'legenda no quadro 0');
      assert.ok(achar(meio, LEGENDA, (c) => branco(c) || (colorido(c) && !verde(c))).length > 30, 'legenda sob a máscara ou ausente');
    });
  }

  test('comp. 7: a rotacao do original e respeitada', async () => {
    const deitado = montarVideo('antes_de_girar.mp4', cinza('320x180'));
    const girado = midia('girado.mp4');
    ffmpeg(['-display_rotation', '90', '-i', deitado, '-c', 'copy', girado]);

    const saida = await cortarComSucesso(await gravar(girado, falas));

    const quadro = lerQuadros(saida.video)[0]!;
    for (const [x, y] of [[6, 6], [263, 6], [6, 473], [263, 473]]) assertPerto(luz(quadro, x!, y!), 128, 14, `canto ${x},${y}`);
  });

  test('comp. 7: a proporcao do pixel e respeitada', async () => {
    const original = montarVideo('pixel_largo.mp4', cinza('160x180', 'setsar=2'));

    const saida = await cortarComSucesso(await gravar(original, falas));

    const quadro = lerQuadros(saida.video)[0]!;
    assertPerto(luz(quadro, 5, 200), 128, 14, 'o vídeo não ocupa a largura');
    assert.ok(luz(quadro, 135, 150) < 120, 'o vídeo ficou em pé');
  });
});

// ---------------------------------------------------------------- ffmpeg parado

describe('T59 comp. 17: FFmpeg parado', () => {
  const relogio = (ritmo: string) => ['-f', 'lavfi', '-i', 'color=s=16x16:r=10:d=6', '-vf', ritmo, '-f', 'null', '-'];

  test('sem avancar pelo tempo limite, e encerrado com ffmpeg_parado', async () => {
    // um quadro, e o seguinte só daqui a 100 s
    const parado = rodarFfmpeg(relogio('setpts=1000*PTS,realtime=limit=200'), { tempoParadoMs: 2_000 });

    await assert.rejects(parado, { codigo: 'ffmpeg_parado' });
  });

  test('lento, mas avancando, passa do tempo limite e termina', async () => {
    const inicio = Date.now();

    const r = await rodarFfmpeg(relogio('realtime'), { tempoParadoMs: 3_000 });

    assert.equal(r.codigo, 0, r.erro);
    assert.ok(Date.now() - inicio > 4_000, 'o comando não foi lento');
  });
});

// ---------------------------------------------------------------- máscara por marca e saída

const lerJson = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf-8'));

/** Os `.json` da pasta que guardam a raiz de dados, em qualquer forma de escrita. */
function jsonComCaminho(pasta: string, raiz: string): string[] {
  const formas = [raiz, raiz.replaceAll('\\', '\\\\'), raiz.replaceAll('\\', '/')];
  return readdirSync(pasta, { recursive: true }).map(String).filter((nome) => nome.endsWith('.json'))
    .filter((nome) => formas.some((forma) => readFileSync(path.join(pasta, nome), 'utf-8').includes(forma)));
}

describe('T61 mascara por marca e pasta do corte', () => {
  let gravacao: Gravacao;
  let semMascara: Awaited<ReturnType<typeof cortarComSucesso>>;
  let comPadrao: Awaited<ReturnType<typeof cortarComSucesso>>;
  const TITULO_ESCRITO = 'Ação! O ../Bicho|Pegou 😀';
  const corteDe = (saida: { video: string }) => lerJson(path.join(path.dirname(saida.video), 'corte.json'));

  before(async () => {
    gravacao = await gravar(montarVideo('saida.mp4', cinza('320x180')), falas, [], { marca: 'canal' });
    semMascara = await cortarComSucesso(gravacao, TITULO_ESCRITO);
    porMascara(gravacao.dados, 'canal', 'mascara.png', [[100, 1700, 200, 100]], { paleta: true });
    comPadrao = await cortarComSucesso(gravacao, TITULO_ESCRITO, ['--de_s=0.5', '--ate_s=1.9']);
  });

  test('T61 item 13: marca sem o arquivo da o aviso sem_mascara', () => {
    assert.ok(temAviso(semMascara, 'sem_mascara'), JSON.stringify(semMascara.avisos));
  });

  test('T61 item 13: marcas/<marca>/mascara.png vale sozinha, com paleta e transparencia', () => {
    const quadro = lerQuadros(comPadrao.video)[0]!;

    assert.ok(!temAviso(comPadrao, 'sem_mascara'), JSON.stringify(comPadrao.avisos));
    assert.ok(verde(pixel(quadro, 50, 437)), `máscara ${pixel(quadro, 50, 437)}`);
    assertPerto(luz(quadro, 135, 240), 128, 14, 'a máscara tapou o vídeo');
  });

  test('T61 item 11: a pasta do corte e cortes/<nn>_<titulo>, com o maior numero mais 1', () => {
    const [primeiro, segundo] = [semMascara, comPadrao].map((s) => path.dirname(s.video));

    assert.equal(path.dirname(primeiro!), path.join(gravacao.live, 'cortes'));
    assert.match(path.basename(primeiro!), /^01_[a-z0-9_]*acao_o_bicho_pegou$/);
    assert.match(path.basename(segundo!), /^02_[a-z0-9_]*acao_o_bicho_pegou$/);
    assert.deepEqual(readdirSync(primeiro!).sort(), ['corte.json', 'video.mp4']);
    assert.deepEqual(listarCortes(gravacao.live), [path.basename(primeiro!), path.basename(segundo!)]);
  });

  test('T61 item 12: corte.json descreve o corte, com as palavras relativas a pasta da live', () => {
    const corte = corteDe(comPadrao);

    assert.deepEqual(Object.keys(corte).sort(),
      ['ate_s', 'de_s', 'duracao_s', 'lufs', 'marca', 'mascara', 'palavras', 'pico_dbtp', 'titulo']);
    assert.match(corte.titulo, /Bicho/);
    assert.deepEqual([corte.de_s, corte.ate_s], [0.5, 1.9]);
    assert.equal(corte.palavras, `transcricao/${NOME_DAS_PALAVRAS}`);
    assert.deepEqual([corte.marca, corte.mascara], ['canal', 'mascara.png']);
    assert.equal(corte.duracao_s, comPadrao.resultado.duracao_s);
    assert.equal(corte.lufs, comPadrao.resultado.lufs);
    assert.equal(corte.pico_dbtp, comPadrao.resultado.pico_dbtp);
    assert.ok(!corteDe(semMascara).mascara, 'sem máscara, o corte.json não cita arquivo');
  });

  test('T61 item 14: nenhum JSON da live guarda caminho absoluto', () => {
    assert.deepEqual(jsonComCaminho(gravacao.live, gravacao.dados), []);
  });

  test('T61 item 13: mascara com caminho nao abre arquivo de fora da marca', async () => {
    mkdirSync(path.join(gravacao.dados, 'fora'), { recursive: true });
    const fora = montarMascara(path.join(gravacao.dados, 'fora', 'x.png'), [[100, 1700, 200, 100]]);
    for (const mascara of ['../../fora/x.png', fora]) {
      const outra = await gravar(midia('saida.mp4'), falas, [], { dados: gravacao.dados, marca: 'vazia', nome: 'outra' });

      const r = await cortar(outra, 'OI', [`--mascara=${mascara}`]);

      if (r.ok) {
        const quadro = lerQuadros(path.resolve(outra.dados, r.resultado.video))[0]!;
        assert.ok(!verde(pixel(quadro, 50, 437)), `abriu ${mascara}`);
      } else {
        assert.deepEqual(listarCortes(outra.live), []);
      }
    }
  });

  test('T61 item 15: limpar nao apaga original, transcricao, corte nem marca', async () => {
    const r = await cli(gravacao.dados, ['limpar', '--escopos=projetos_e_outputs,lives', '--confirmar=CONFIRMAR_LIMPEZA']);

    assert.equal(r.codigo, 0, r.stderr);
    for (const arquivo of [gravacao.original, gravacao.palavras, semMascara.video, comPadrao.video,
      path.join(gravacao.dados, 'marcas', 'canal', 'mascara.png')]) {
      assert.ok(existsSync(arquivo), `o limpar apagou ${arquivo}`);
    }
  });
});

describe('T61 numeracao e portabilidade', () => {
  test('item 11: o numero segue o maior que existe, e passa de 99 para 100', async () => {
    const gravacao = await gravar(montarVideo('numero.mp4', curto), falas);
    mkdirSync(path.join(gravacao.live, 'cortes', '99_velho'), { recursive: true });
    mkdirSync(path.join(gravacao.live, 'cortes', '07_antigo'));

    const saida = await cortarComSucesso(gravacao, 'NOVO');

    assert.equal(path.basename(path.dirname(saida.video)), '100_novo');
  });

  test('item 11: 30 cortes publicados ao mesmo tempo, por 6 processos, ganham 30 numeros diferentes', async () => {
    const live = novaPasta('live_disputada_');
    const processos = Array.from({ length: 6 }, (_, i) => spawn(process.execPath,
      ['--input-type=module', '-e', PUBLICADOR, PUBLICAR_CORTE, live, `p${i}`], { timeout: 60_000 }));
    const fins = processos.map((p) => new Promise<string>((resolver) => {
      let erro = '';
      p.stderr.on('data', (parte) => (erro += parte));
      p.on('close', (codigo) => resolver(codigo === 0 ? '' : `saída ${codigo}: ${erro}`));
    }));
    await Promise.all(processos.map((p) => new Promise((pronto) => p.stdout.once('data', pronto))));

    const instante = Date.now() + 500;
    processos.forEach((p) => p.stdin.end(String(instante)));

    assert.deepEqual(await Promise.all(fins), ['', '', '', '', '', '']);
    const numeros = listarCortes(live).filter((n) => /^\d/.test(n)).map((n) => Number(n.split('_')[0])).sort((x, y) => x - y);
    assert.deepEqual(numeros, Array.from({ length: 30 }, (_, i) => i + 1));
  });

  test('prova: guardar, extrair e montar; a pasta movida e renomeada monta de novo, sem extrair nem transcrever', async () => {
    const [velha, nova] = [novaPasta('raiz_velha_'), novaPasta('raiz_nova_')];
    mkdirSync(path.join(velha, 'input', 'lives'), { recursive: true });
    const entrada = path.join(velha, 'input', 'lives', 'Minha Live.MP4');
    copyFileSync(montarVideo('portatil.mp4', curto), entrada);
    const guardada = await ferramenta(velha, ['live-guardar', `--arquivo=${entrada}`, '--dono=eu', '--marca=canal']);
    assert.equal(guardada.ok, true, JSON.stringify(guardada));
    const [nome] = readdirSync(path.join(velha, 'lives')).filter((n) => statSync(path.join(velha, 'lives', n)).isDirectory());
    const live = path.join(velha, 'lives', nome!);
    const som = await ferramenta(velha, ['audio-extrair', `--live=${nome}`]);
    assert.equal(som.ok, true, JSON.stringify(som));
    escreverPalavras(live, falas);
    porMascara(velha, 'canal', 'mascara.png', [[100, 1700, 200, 100]]);
    const montar = (dados: string, pasta: string) => cortarComSucesso(
      { dados, live: pasta, transcricao: '', original: '', palavras: path.join(pasta, 'transcricao', NOME_DAS_PALAVRAS) });
    const antes = await montar(velha, live);
    assert.deepEqual(jsonComCaminho(live, velha), []);

    const destino = path.join(nova, 'lives', 'outro_nome');
    mkdirSync(path.join(nova, 'lives'));
    renameSync(live, destino);
    cpSync(path.join(velha, 'marcas'), path.join(nova, 'marcas'), { recursive: true });
    rmSync(velha, { recursive: true, force: true });

    const depois = await montar(nova, destino);

    assert.ok(depois.video.startsWith(path.join(destino, 'cortes') + path.sep), depois.video);
    assert.match(path.basename(path.dirname(depois.video)), /^02_/);
    assert.ok(!temAviso(depois, 'sem_mascara'), JSON.stringify(depois.avisos));
    assert.equal(depois.resultado.duracao_s, antes.resultado.duracao_s);
    assert.deepEqual(jsonComCaminho(destino, nova), []);
    assert.deepEqual(jsonComCaminho(destino, velha), []);
  });
});

test('T59 comp. 11: titulo de 40 letras com | e linha de 26 letras sao aceitos', async () => {
  const gravacao = await gravar(montarVideo('limite.mp4', cinza('320x180')), falas);

  await cortarComSucesso(gravacao, `${'A'.repeat(20)}|${'B'.repeat(20)}`);
  await cortarComSucesso(gravacao, 'A'.repeat(26));
});

// Caso real de trava: com este som de 1,2 s, o FFmpeg não terminava.
test('T59 comp. 6 e 17: um corte de 1,2 s com um tom curto termina', async () => {
  const gravacao = await gravar(montarVideo('trava.mp4', curto), falas);

  const r = await ferramenta(gravacao.dados, ['corte-montar', `--palavras=${gravacao.palavras}`, '--titulo=OI'], {}, 120_000);

  assert.equal(r.ok, true, JSON.stringify(r));
});
