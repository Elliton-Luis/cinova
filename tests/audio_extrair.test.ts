// T57 e T61: `audio-extrair`, pelo comando real e pelos arquivos da pasta da live.
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import {
  appendFileSync, copyFileSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, renameSync,
  rmSync, statSync, symlinkSync, utimesSync, writeFileSync, realpathSync } from 'node:fs';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ambienteDoFilho } from './copia_do_repositorio.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';
import { idDoArquivo, montarLive, type LiveDeTeste } from './live_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const TOLERANCIA_S = 0.05;
const AMOSTRAS_POR_S = 16_000;
const SEGREDOS = ['TITULO_SECRETO', 'AUTOR_SECRETO', 'COMENTARIO_SECRETO', 'CAPITULO_SECRETO', 'FAIXA_SECRETA'];

// ---------------------------------------------------------------- arquivos montados

const MIDIA = path.join(PASTA_DADOS_TESTE, 'midia');
const midia = (nome: string) => path.join(MIDIA, nome);

const tela = (duracao: number) => ['-f', 'lavfi', '-i', `color=c=black:s=176x144:r=24:d=${duracao}`];

function bipes(duracao: number, ...inicios: number[]): string[] {
  const janelas = inicios.map((i) => `between(t,${i},${i + 0.2})`).join('+');
  return ['-f', 'lavfi', '-i', `aevalsrc='0.5*sin(2*PI*1000*t)*(${janelas})':s=48000:d=${duracao}`];
}

const VIDEO = ['-c:v', 'mpeg4'];
const PCM = ['-c:a', 'pcm_s16le'];

function montarArquivos(): void {
  mkdirSync(MIDIA, { recursive: true });
  ffmpeg([...tela(6), ...bipes(6, 1, 4), ...VIDEO, '-c:a', 'aac', midia('inteiro.mp4')]);
  ffmpeg([...tela(5), '-itsoffset', '2', ...bipes(3, 0.5), ...VIDEO, ...PCM, midia('atrasado.mkv')]);
  ffmpeg([...tela(5), '-itsoffset', '2', ...bipes(3, 0.5), '-c:v', 'mpeg2video', '-c:a', 'aac', midia('atrasado.ts')]);
  writeFileSync(midia('sem_duracao.webm'), webmDeNavegador());
  ffmpeg([...tela(6), ...bipes(4, 0.5, 3), ...VIDEO, ...PCM,
    '-af', "asetpts='if(gte(T,2),PTS+1/TB,PTS)'", midia('lacuna.mkv')]);
  ffmpeg([...bipes(4, 1), ...PCM, midia('quatro.wav')]);
  ffmpeg([...tela(5), ...bipes(5, 1), ...bipes(5, 3), '-map', '0', '-map', '1', '-map', '2',
    ...VIDEO, ...PCM, midia('faixas.mkv')]);
  ffmpeg(['-f', 'lavfi', '-i', 'anoisesrc=d=5:a=0.4:r=48000:seed=7', ...PCM, midia('ruido.wav')]);
  ffmpeg([...tela(3), ...VIDEO, midia('sem_som.mp4')]);
  writeFileSync(midia('capitulos.txt'),
    ';FFMETADATA1\ntitle=TITULO_SECRETO\nartist=AUTOR_SECRETO\ncomment=COMENTARIO_SECRETO\n'
    + '[CHAPTER]\nTIMEBASE=1/1000\nSTART=0\nEND=2000\ntitle=CAPITULO_SECRETO\n');
  ffmpeg([...tela(3), ...bipes(3, 1), '-i', midia('capitulos.txt'), '-map_metadata', '2', '-map_chapters', '2',
    ...VIDEO, ...PCM, '-metadata:s:a:0', 'title=FAIXA_SECRETA', midia('segredo.mkv')]);
  ffmpeg(['-f', 'lavfi', '-i', 'color=c=red:s=300x300', '-frames:v', '1', midia('capa.png')]);
  ffmpeg([...bipes(3, 1), '-i', midia('capa.png'), '-map', '0', '-map', '1', '-c:a', 'libmp3lame', '-c:v', 'png',
    '-disposition:v', 'attached_pic', '-id3v2_version', '3', midia('musica.mp3')]);
  ffmpeg(['-display_rotation', '90', '-i', midia('inteiro.mp4'), '-c', 'copy', midia('girado.mp4')]);
  writeFileSync(midia('lixo.mp4'), 'isto nao e um video');
  ffmpeg([...tela(5), ...bipes(4, 0.5, 3), ...VIDEO, ...PCM,
    '-af', "asetpts='if(gte(T,2),PTS+0.09/TB,PTS)'", midia('salto.mkv')]);
  montarFaixas('uma_voz.mka', [tom(0.5)]);
  montarFaixas('voz_entre_quatro.mka', [tom(0.5), tom(0), tom(0), tom(0)]);
  montarFaixas('quatro_altas.mka', [tom(0.8), tom(0.8), tom(0.8), tom(0.8)]);
  writeFileSync(midia('vazio.wav'), wavSemAmostras());
}

/** WebM escrito num pipe: o FFmpeg não volta ao começo para gravar a duração. */
function webmDeNavegador(): Buffer {
  const r = spawnSync('ffmpeg', ['-v', 'error', ...tela(6), ...bipes(6, 1, 4),
    '-c:v', 'libvpx', '-c:a', 'libopus', '-f', 'webm', 'pipe:1'], { maxBuffer: 32 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  return r.stdout;
}

const tom = (amplitude: number) => ['-f', 'lavfi', '-i', `aevalsrc='${amplitude}*sin(2*PI*440*t)':s=48000:d=2`];

function montarFaixas(nome: string, faixas: string[][]): void {
  const mapas = faixas.flatMap((_, i) => ['-map', `${i}`]);
  ffmpeg([...faixas.flat(), ...mapas, ...PCM, midia(nome)]);
}

function wavSemAmostras(): Buffer {
  const cabecalho = Buffer.alloc(44);
  cabecalho.write('RIFF', 0);
  cabecalho.writeUInt32LE(36, 4);
  cabecalho.write('WAVEfmt ', 8);
  cabecalho.writeUInt32LE(16, 16);
  cabecalho.writeUInt16LE(1, 20);
  cabecalho.writeUInt16LE(1, 22);
  cabecalho.writeUInt32LE(16_000, 24);
  cabecalho.writeUInt32LE(32_000, 28);
  cabecalho.writeUInt16LE(2, 32);
  cabecalho.writeUInt16LE(16, 34);
  cabecalho.write('data', 36);
  return cabecalho;
}

// ---------------------------------------------------------------- comando real

// Caminho real: a ferramenta devolve o caminho real, e o TEMP pode ter nome curto (RUNNER~1).
const novaPastaDeDados = () => realpathSync.native(mkdtempSync(path.join(PASTA_DADOS_TESTE, 'dados_')));

type Execucao = { pid?: number; codigo: number | null; stdout: string; stderr: string };

function cli(dados: string, args: string[], opcoesDoNode: string[] = [], extras = {}): Promise<Execucao> {
  const filho = spawn(process.execPath, [...opcoesDoNode, 'cabine/cli.ts', ...args], {
    cwd: REPOSITORIO, env: ambienteDoFilho({ HS_RAIZ_DADOS: dados, ...extras }), timeout: 60_000,
  });
  let stdout = '';
  let stderr = '';
  filho.stdout.on('data', (parte) => (stdout += parte));
  filho.stderr.on('data', (parte) => (stderr += parte));
  return new Promise((resolver) =>
    filho.on('close', (codigo) => resolver({ pid: filho.pid, codigo, stdout, stderr })));
}

const novaLive = (nome: string) => montarLive(novaPastaDeDados(), midia(nome));
const pastaSom = (live: LiveDeTeste) => path.join(live.pasta, 'som');

async function extrairPor(raiz: string, live: string, ...extras: string[]) {
  const execucao = await cli(raiz, ['audio-extrair', `--live=${live}`, ...extras, '--json']);
  const linha = execucao.stdout.trim();
  assert.ok(linha.startsWith('{'), `sem JSON (saída ${execucao.codigo}): ${linha}\n${execucao.stderr}`);
  return { codigo: execucao.codigo, ...JSON.parse(linha) };
}

const extrair = (live: LiveDeTeste, ...extras: string[]) => extrairPor(live.raiz, live.nome, ...extras);

async function extrairComSucesso(live: LiveDeTeste, ...extras: string[]) {
  const resposta = await extrair(live, ...extras);
  assert.equal(resposta.ok, true, JSON.stringify(resposta));
  assert.equal(resposta.codigo, 0);
  assert.ok(path.isAbsolute(resposta.resultado.audio), resposta.resultado.audio);
  return { ...resposta, som: path.resolve(resposta.resultado.audio) };
}

const sonsNaRaiz = (raiz: string) => arvore(raiz).filter((n) => /\.(ogg|tmp)$/.test(n));

async function assertRecusaDaLive(live: LiveDeTeste, codigo: string, saida: number, ...extras: string[]) {
  const resposta = await extrair(live, ...extras);
  assert.equal(resposta.ok, false, JSON.stringify(resposta));
  assert.deepEqual(resposta.erros.map((e: { codigo: string }) => e.codigo), [codigo]);
  assert.equal(resposta.codigo, saida);
  assert.deepEqual(sonsNaRaiz(live.raiz), [], 'o erro deixou som na pasta');
}

const assertRecusa = (nome: string, codigo: string, saida: number, ...extras: string[]) =>
  assertRecusaDaLive(novaLive(nome), codigo, saida, ...extras);

// Espião da troca do parcial pelo .ogg: anota a origem de cada troca e, a pedido, a faz falhar.
const ESPIAO_DA_TROCA = `
  import fs from 'node:fs';
  import { syncBuiltinESMExports } from 'node:module';
  const trocar = fs.renameSync;
  fs.renameSync = (de, para) => {
    if (!String(para).endsWith('.ogg')) return trocar(de, para);
    fs.appendFileSync(process.env.T57_REGISTRO, String(de) + '\\n');
    if (process.env.T57_FALHAR) throw Object.assign(new Error('troca recusada'), { code: 'EXDEV' });
    return trocar(de, para);
  };
  syncBuiltinESMExports();
`;

async function extrairEspiando({ raiz: dados, nome }: LiveDeTeste, falhar: boolean) {
  const espiao = path.join(dados, 'espiao.mjs');
  const registro = path.join(dados, 'trocas.txt');
  writeFileSync(espiao, ESPIAO_DA_TROCA);
  const execucao = await cli(dados, ['audio-extrair', `--live=${nome}`, '--json'],
    ['--import', pathToFileURL(espiao).href], { T57_REGISTRO: registro, T57_FALHAR: falhar ? '1' : '' });
  const parciais = readFileSync(registro, 'utf-8').trim().split('\n').map((p) => path.basename(p));
  return { ...execucao, parciais };
}

// ---------------------------------------------------------------- leitura dos arquivos

function arvore(pasta: string): string[] {
  if (!existsSync(pasta)) return [];
  return readdirSync(pasta, { recursive: true, withFileTypes: true })
    .filter((item) => item.isFile())
    .map((item) => path.relative(pasta, path.join(item.parentPath, item.name)).replaceAll('\\', '/'))
    .sort();
}

const bytesDe = (arquivo: string) => readFileSync(arquivo);
function decodificar(som: string): Int16Array {
  const r = spawnSync('ffmpeg', ['-v', 'error', '-i', som, '-f', 's16le', '-ac', '1', '-ar', `${AMOSTRAS_POR_S}`, '-'],
    { maxBuffer: 32 * 1024 * 1024 });
  assert.equal(r.status, 0, String(r.stderr));
  return new Int16Array(new Uint8Array(r.stdout).buffer);
}

/** Instantes (s) em que um bipe começa: som alto depois de pelo menos 0,1 s de silêncio. */
function iniciosDosBipes(som: string): number[] {
  const inicios: number[] = [];
  let ultimaAlta = -AMOSTRAS_POR_S;
  decodificar(som).forEach((amostra, i) => {
    if (Math.abs(amostra) < 3000) return;
    if (i - ultimaAlta > AMOSTRAS_POR_S / 10) inicios.push(i / AMOSTRAS_POR_S);
    ultimaAlta = i;
  });
  return inicios;
}

/** Pico e valor eficaz do trecho do meio, longe das bordas do arquivo. */
function medirNivel(som: string): { pico: number; eficaz: number } {
  const meio = decodificar(som).subarray(AMOSTRAS_POR_S / 2, (AMOSTRAS_POR_S * 3) / 2);
  const pico = meio.reduce((maior, a) => Math.max(maior, Math.abs(a)), 0);
  const eficaz = Math.sqrt(meio.reduce((soma, a) => soma + a * a, 0) / meio.length);
  return { pico, eficaz };
}

const duracaoDe = (som: string) => decodificar(som).length / AMOSTRAS_POR_S;

function assertPerto(obtido: number, esperado: number, folga = TOLERANCIA_S): void {
  assert.ok(Math.abs(obtido - esperado) <= folga, `esperado ${esperado} ± ${folga}, obtido ${obtido}`);
}

function assertBipes(som: string, ...esperados: number[]): void {
  const obtidos = iniciosDosBipes(som);
  assert.equal(obtidos.length, esperados.length, `bipes em ${obtidos.join(', ')}`);
  esperados.forEach((esperado, i) => assertPerto(obtidos[i], esperado));
}

function sondar(arquivo: string) {
  const r = spawnSync('ffprobe',
    ['-v', 'error', '-show_streams', '-show_format', '-show_chapters', '-of', 'json', arquivo], { encoding: 'utf-8' });
  assert.equal(r.status, 0, r.stderr);
  return JSON.parse(r.stdout);
}

// ---------------------------------------------------------------- testes

describe('T57 e T61 audio-extrair', { concurrency: 6 }, () => {
  before(montarArquivos);

  test('T61-7 e 14: a live grava som/som.ogg, descreve o resultado e nao guarda caminho de fora', async () => {
    const live = novaLive('inteiro.mp4');
    const antes = { bytes: bytesDe(live.original), quando: statSync(live.original).mtimeMs };

    const r = await extrairComSucesso(live);

    assert.equal(r.resultado.id, idDoArquivo(live.original));
    assert.equal(r.som, path.join(pastaSom(live), 'som.ogg'));
    assert.deepEqual(arvore(live.pasta), ['live.json', 'original.mp4', 'som/som.ogg']);
    assertPerto(r.resultado.duracao_s, duracaoDe(r.som));
    assertPerto(r.resultado.tamanho_mb, statSync(r.som).size / 1_000_000, 0.06);
    assert.equal(r.resultado.inicio_s, 0);
    assert.equal(r.resultado.tem_video, true);
    assert.ok(!('repetido' in r.resultado));
    assert.deepEqual(r.avisos, []);
    assert.match(r.proximo, /audio-transcrever/);
    assert.match(r.proximo, /"[^"]*som\.ogg"/);
    assertSemCaminhoDeFora(live);
    assert.ok(bytesDe(live.original).equals(antes.bytes), 'o original mudou');
    assert.equal(statSync(live.original).mtimeMs, antes.quando);
  });

  test('comp. 3: os bipes do video inteiro ficam no mesmo instante', async () => {
    const r = await extrairComSucesso(novaLive('inteiro.mp4'));

    assertBipes(r.som, 1, 4);
    assertPerto(duracaoDe(r.som), 6);
  });

  test('comp. 2: o som e Opus, mono, de 16 kHz e perto de 32 kbps', async () => {
    const r = await extrairComSucesso(novaLive('ruido.wav'));

    const { streams } = sondar(r.som);
    assert.equal(streams.length, 1);
    assert.equal(streams[0].codec_name, 'opus');
    assert.equal(streams[0].channels, 1);
    const bytes = bytesDe(r.som);
    assert.equal(bytes.readUInt32LE(bytes.indexOf('OpusHead') + 12), 16_000);
    const kbps = (bytes.length * 8) / duracaoDe(r.som) / 1000;
    assert.ok(kbps > 26 && kbps < 40, `taxa de ${kbps} kbps`);
  });

  test('comp. 3: audio que comeca 2 s depois do video ganha silencio no comeco', async () => {
    const r = await extrairComSucesso(novaLive('atrasado.mkv'));

    assertBipes(r.som, 2.5);
  });

  test('comp. 3: em trecho, o instante 0 e de_s mesmo antes de o audio comecar', async () => {
    const r = await extrairComSucesso(novaLive('atrasado.mkv'), '--de_s=1', '--ate_s=4');

    assertBipes(r.som, 1.5);
  });

  test('comp. 3: em .ts, o audio que comeca 2 s depois do video mantem o atraso', async () => {
    const r = await extrairComSucesso(novaLive('atrasado.ts'));

    assertBipes(r.som, 2.5);
    assertPerto(duracaoDe(r.som), 5);
  });

  test('comp. 3: buraco no meio e falta de audio no fim do video viram silencio', async () => {
    const r = await extrairComSucesso(novaLive('lacuna.mkv'));

    assertBipes(r.som, 0.5, 4);
    assertPerto(duracaoDe(r.som), 6);
  });

  test('entrada e comp. 2: trecho grava som_<de>_<ate>.ogg em milissegundos', async () => {
    const live = novaLive('inteiro.mp4');

    const r = await extrairComSucesso(live, '--de_s=0.5', '--ate_s=4.5');

    assert.deepEqual(arvore(pastaSom(live)), ['som_500_4500.ogg']);
    assert.equal(r.som, path.join(pastaSom(live), 'som_500_4500.ogg'));
    assert.equal(r.resultado.inicio_s, 0.5);
    assertPerto(r.resultado.duracao_s, 4);
    assertPerto(duracaoDe(r.som), 4);
    assertBipes(r.som, 0.5, 3.5);
    assert.match(r.proximo, /"[^"]*som_500_4500\.ogg"/);
  });

  test('comp. 2: os milissegundos do nome sao arredondados', async () => {
    const r = await extrairComSucesso(novaLive('quatro.wav'), '--de_s=0.4996', '--ate_s=3.5004');

    assert.equal(path.basename(r.som), 'som_500_3500.ogg');
  });

  test('entrada: so de_s vai ate o fim', async () => {
    const r = await extrairComSucesso(novaLive('quatro.wav'), '--de_s=0.5');

    assert.equal(path.basename(r.som), 'som_500_4000.ogg');
    assert.equal(r.resultado.inicio_s, 0.5);
    assertPerto(duracaoDe(r.som), 3.5);
    assertBipes(r.som, 0.5);
  });

  test('entrada: so ate_s comeca no zero', async () => {
    const r = await extrairComSucesso(novaLive('quatro.wav'), '--ate_s=2');

    assert.equal(path.basename(r.som), 'som_0_2000.ogg');
    assert.equal(r.resultado.inicio_s, 0);
    assertPerto(duracaoDe(r.som), 2);
    assertBipes(r.som, 1);
  });

  test('comp. 3: salto de 90 ms no audio vira silencio', async () => {
    const r = await extrairComSucesso(novaLive('salto.mkv'));

    assertBipes(r.som, 0.5, 3.09);
  });

  test('comp. 6: voz em 1 de 4 faixas mantem o pico', async () => {
    const sozinha = await extrairComSucesso(novaLive('uma_voz.mka'));
    const entreQuatro = await extrairComSucesso(novaLive('voz_entre_quatro.mka'));

    const diferenca = 20 * Math.log10(medirNivel(entreQuatro.som).pico / medirNivel(sozinha.som).pico);
    assert.ok(Math.abs(diferenca) <= 1, `diferença de ${diferenca} dB`);
  });

  test('comp. 6: quatro faixas altas nao estouram', async () => {
    const r = await extrairComSucesso(novaLive('quatro_altas.mka'));

    // Senoide inteira tem valor eficaz de 0,71 do pico; cortada no teto, passa de 0,9.
    const { pico, eficaz } = medirNivel(r.som);
    assert.ok(eficaz / pico < 0.8, `eficaz/pico = ${eficaz / pico}`);
  });

  test('comp. 4: o som nao leva titulo, autor, comentario, capitulo nem imagem', async () => {
    const r = await extrairComSucesso(novaLive('segredo.mkv'));

    const bytes = bytesDe(r.som);
    assert.deepEqual(SEGREDOS.filter((segredo) => bytes.includes(segredo)), []);
    const { streams, chapters } = sondar(r.som);
    assert.deepEqual(chapters, []);
    assert.deepEqual(streams.map((s: { codec_type: string }) => s.codec_type), ['audio']);
  });

  test('comp. 5: duas extracoes do mesmo original geram os mesmos bytes', async () => {
    const primeira = await extrairComSucesso(novaLive('inteiro.mp4'));
    const segunda = await extrairComSucesso(novaLive('inteiro.mp4'));

    assert.ok(bytesDe(primeira.som).equals(bytesDe(segunda.som)));
  });

  test('comp. 6: duas faixas sao misturadas, com o aviso varias_faixas', async () => {
    const r = await extrairComSucesso(novaLive('faixas.mkv'));

    assertBipes(r.som, 1, 3);
    assert.ok(r.avisos.some((aviso: string) => aviso.includes('varias_faixas')), JSON.stringify(r.avisos));
  });

  test('T61-7: o id vem do live.json', async () => {
    const live = montarLive(novaPastaDeDados(), midia('quatro.wav'), { ficha: { id: 'abcdefabcdef' } });

    const r = await extrairComSucesso(live);

    assert.equal(r.resultado.id, 'abcdefabcdef');
  });

  test('T61-7: --live aceita o caminho de uma pasta de lives/, com espaco e acento', async () => {
    const raiz = path.join(novaPastaDeDados(), 'pasta com espaço ção');
    const live = montarLive(raiz, midia('quatro.wav'), { nome: 'live ção' });

    const r = await extrairPor(raiz, live.pasta);

    assert.equal(r.ok, true, JSON.stringify(r));
    assert.equal(path.resolve(r.resultado.audio), path.join(pastaSom(live), 'som.ogg'));
  });

  const FORA_DE_LIVES = [
    ['uma pasta de fora', (raiz: string) => {
      mkdirSync(path.join(raiz, 'lives'));
      return montarLive(path.join(raiz, 'copia'), midia('quatro.wav')).pasta;
    }],
    ['um nome que sobe com ..', (raiz: string) => {
      montarLive(path.join(raiz, 'copia'), midia('quatro.wav'), { nome: 'x' });
      mkdirSync(path.join(raiz, 'lives'));
      return 'lives/../copia/lives/x';
    }],
    ['uma pasta que nao e filha direta', (raiz: string) =>
      montarLive(raiz, midia('quatro.wav'), { nome: 'grupo/x' }).pasta],
    ['um atalho em lives/ para fora', (raiz: string) => {
      const fora = montarLive(path.join(raiz, 'copia'), midia('quatro.wav'), { nome: 'x' }).pasta;
      mkdirSync(path.join(raiz, 'lives'), { recursive: true });
      symlinkSync(fora, path.join(raiz, 'lives', 'atalho'), 'junction');
      return 'atalho';
    }],
  ] as const;
  for (const [caso, montar] of FORA_DE_LIVES) {
    test(`T61-7: --live com ${caso} e recusado, sem som`, async () => {
      const raiz = novaPastaDeDados();
      const alvo = montar(raiz);

      const r = await extrairPor(raiz, alvo);

      assert.equal(r.ok, false, JSON.stringify(r));
      assert.notEqual(r.erros[0].codigo, 'falha_interna');
      assert.deepEqual(sonsNaRaiz(raiz), []);
    });
  }

  test('T61-7: original ausente e original_sumiu', async () => {
    const live = novaLive('quatro.wav');
    rmSync(live.original);

    await assertRecusaDaLive(live, 'original_sumiu', 1);
  });

  test('T61-7: original com outro tamanho e original_sumiu', async () => {
    const live = novaLive('quatro.wav');
    appendFileSync(live.original, 'x');

    await assertRecusaDaLive(live, 'original_sumiu', 1);
  });

  for (const original of ['../fora.wav', 'som/../../fora.wav', '..\\fora.wav']) {
    test(`T61-6: live.json com original ${original} e live_invalida`, async () => {
      const raiz = novaPastaDeDados();
      const live = montarLive(raiz, midia('quatro.wav'), { ficha: { original } });
      copyFileSync(midia('quatro.wav'), path.join(raiz, 'lives', 'fora.wav'));

      await assertRecusaDaLive(live, 'live_invalida', 1);
    });
  }

  test('T61 prova: o que live-guardar grava serve ao audio-extrair, e a peca comum usa os mesmos campos', async () => {
    const live = await guardar('inteiro.mp4');

    const r = await extrairComSucesso(live);

    assertBipes(r.som, 1, 4);
    assert.deepEqual(Object.keys(live.ficha).sort(), Object.keys(novaLive('inteiro.mp4').ficha).sort());
    assertSemCaminhoDeFora(live);
  });

  test('T57-7 pela ficha: largura e altura contam a rotacao', async () => {
    const { ficha } = await guardar('girado.mp4');

    assert.equal(ficha.largura, 144);
    assert.equal(ficha.altura, 176);
  });

  test('T57-7 e 8 pela ficha: capa de musica nao e video', async () => {
    const live = await guardar('musica.mp3');

    const r = await extrairComSucesso(live);

    assert.equal(r.resultado.tem_video, false);
    assert.ok(!live.ficha.largura && !live.ficha.altura, JSON.stringify(live.ficha));
  });

  test('T57-7 pela ficha: webm sem duracao declarada tem a duracao medida', async () => {
    assert.equal(sondar(midia('sem_duracao.webm')).format.duration, undefined, 'o webm montado declara a duração');
    const live = await guardar('sem_duracao.webm');

    const r = await extrairComSucesso(live);

    assertPerto(live.ficha.duracao_s as number, 6);
    assertPerto(r.resultado.duracao_s, 6);
    assertBipes(r.som, 1, 4);
  });

  test('comp. 9: a mesma entrada devolve o que existe, sem gravar o som de novo', async () => {
    const live = novaLive('quatro.wav');
    const primeira = await extrairComSucesso(live);
    const marca = new Date('2020-01-01T00:00:00Z');
    utimesSync(primeira.som, marca, marca);

    const segunda = await extrairComSucesso(live);

    assert.equal(segunda.resultado.repetido, true);
    assert.equal(segunda.som, primeira.som);
    assert.equal(segunda.resultado.id, primeira.resultado.id);
    assertPerto(segunda.resultado.duracao_s, primeira.resultado.duracao_s);
    assert.equal(statSync(primeira.som).mtimeMs, marca.getTime());
  });

  test('comp. 9: outro trecho do mesmo original nao e repetido', async () => {
    const live = novaLive('quatro.wav');
    await extrairComSucesso(live);

    const r = await extrairComSucesso(live, '--de_s=1');

    assert.ok(!('repetido' in r.resultado));
    assert.deepEqual(arvore(pastaSom(live)), ['som.ogg', 'som_1000_4000.ogg']);
  });

  test('T61-14 e prova: a pasta renomeada e levada a outra raiz continua, sem extrair de novo', async () => {
    const live = novaLive('quatro.wav');
    await extrairComSucesso(live);
    const raiz = novaPastaDeDados();
    const nova = { ...live, raiz, nome: 'outro_nome', pasta: path.join(raiz, 'lives', 'outro_nome') };
    mkdirSync(path.join(raiz, 'lives'));
    renameSync(live.pasta, nova.pasta);

    const r = await extrairComSucesso(nova);

    assert.equal(r.resultado.repetido, true);
    assert.equal(r.som, path.join(pastaSom(nova), 'som.ogg'));
    assertSemCaminhoDeFora(live);
    assertSemCaminhoDeFora(nova);
  });

  test('comp. 9: duas chamadas juntas dao certo e nao deixam arquivo parcial', async () => {
    const live = novaLive('inteiro.mp4');

    const [a, b] = await Promise.all([extrairComSucesso(live), extrairComSucesso(live)]);

    assert.equal(a.som, b.som);
    assert.deepEqual(arvore(pastaSom(live)), ['som.ogg']);
    assertBipes(a.som, 1, 4);
  });

  test('comp. 9: o som e escrito num parcial com o PID no nome, trocado no fim', async () => {
    const r = await extrairEspiando(novaLive('quatro.wav'), false);

    assert.equal(r.codigo, 0, r.stdout + r.stderr);
    assert.equal(r.parciais.length, 1);
    assert.notEqual(r.parciais[0], 'som.ogg');
    assert.match(r.parciais[0], new RegExp(`(?<!\\d)${r.pid}(?!\\d)`));
  });

  test('comp. 9: falha ao trocar o parcial pelo definitivo nao deixa o parcial', async () => {
    const live = novaLive('quatro.wav');

    const r = await extrairEspiando(live, true);

    assert.equal(r.codigo, 1, r.stdout + r.stderr);
    assert.equal(JSON.parse(r.stdout).ok, false);
    assert.deepEqual(arvore(live.pasta), ['live.json', 'original.wav']);
  });

  test('comp. 10: video sem audio e recusado com sem_som', async () => {
    await assertRecusa('sem_som.mp4', 'sem_som', 1);
  });

  test('comp. 10: arquivo que o FFmpeg nao abre e recusado com arquivo_invalido', async () => {
    await assertRecusa('lixo.mp4', 'arquivo_invalido', 1);
  });

  test('comp. 12: o progresso sai so no stderr', async () => {
    const live = novaLive('inteiro.mp4');

    const execucao = await cli(live.raiz, ['audio-extrair', `--live=${live.nome}`, '--json']);

    assert.equal(execucao.codigo, 0, execucao.stdout + execucao.stderr);
    assert.match(execucao.stderr, /^progresso \d{1,3}%$/m);
    assert.doesNotMatch(execucao.stdout, /progress/);
    assert.equal(execucao.stdout.trim().split('\n').length, 1);
  });

  test('comp. 10: audio de duracao 0 e recusado com arquivo_invalido', async () => {
    await assertRecusa('vazio.wav', 'arquivo_invalido', 1);
  });

  const TRECHOS_INVALIDOS = [
    ['ate_s igual a de_s', ['--de_s=2', '--ate_s=2']],
    ['ate_s menor que de_s', ['--de_s=3', '--ate_s=2']],
    ['ate_s zero sem de_s', ['--ate_s=0']],
    ['de_s igual a duracao', ['--de_s=4']],
    ['de_s acima da duracao', ['--de_s=5', '--ate_s=6']],
    ['ate_s 0,06 s alem da duracao', ['--ate_s=4.06']],
  ] as const;
  for (const [caso, args] of TRECHOS_INVALIDOS) {
    test(`comp. 10: ${caso} e trecho_invalido`, async () => {
      await assertRecusa('quatro.wav', 'trecho_invalido', 1, ...args);
    });
  }

  test('comp. 10: ate_s ate 0,05 s alem da duracao vale', async () => {
    const r = await extrairComSucesso(novaLive('quatro.wav'), '--ate_s=4.04');

    assertPerto(duracaoDe(r.som), 4);
  });

  test('comp. 10: de_s um pouco antes do fim vale', async () => {
    const r = await extrairComSucesso(novaLive('quatro.wav'), '--de_s=3.8');

    assertPerto(duracaoDe(r.som), 0.2);
  });

  test('entrada: de_s negativo e valor_invalido', async () => {
    await assertRecusa('quatro.wav', 'valor_invalido', 2, '--de_s=-0.1');
  });

  test('entrada: ate_s negativo e valor_invalido', async () => {
    await assertRecusa('quatro.wav', 'valor_invalido', 2, '--ate_s=-1');
  });

  test('T61-7: live e obrigatorio', async () => {
    const execucao = await cli(novaPastaDeDados(), ['audio-extrair', '--json']);

    assert.equal(execucao.codigo, 2, execucao.stdout + execucao.stderr);
    assert.equal(JSON.parse(execucao.stdout).erros[0].codigo, 'parametro_faltando');
  });

  test('T61-7: live substitui arquivo, que passa a ser desconhecido', async () => {
    await assertRecusa('quatro.wav', 'parametro_desconhecido', 2, '--arquivo=x.wav');
  });

  test('T61-16: /lives/ esta no .gitignore no lugar de /gravacoes/', () => {
    const linhas = readFileSync(path.join(REPOSITORIO, '.gitignore'), 'utf-8').split(/\r?\n/);

    assert.ok(linhas.includes('/lives/'));
    assert.ok(!linhas.includes('/gravacoes/'));
  });

  const CONFIRMAR = '--confirmar=CONFIRMAR_LIMPEZA';
  const LIMPEZAS = [
    ['limpar sem --escopos nao apaga o som das lives', [CONFIRMAR], true],
    ['limpar --escopos=lives sem confirmar nao apaga', ['--escopos=lives'], true],
    ['limpar --escopos=lives confirmado apaga o som', ['--escopos=lives', CONFIRMAR], false],
  ] as const;
  for (const [caso, args, fica] of LIMPEZAS) {
    test(`T61-15: ${caso}`, async () => {
      const dados = novaPastaDeDados();
      const [som] = criarEmLives(dados, ['a/som/som.ogg', 'a/live.json']);

      await limpar(dados, args);

      assert.equal(existsSync(som), fica);
    });
  }

  test('T61-15: a limpeza so apaga o som de nome exato e os parciais dele', async () => {
    const dados = novaPastaDeDados();
    const REFAZ_DE_GRACA = [
      'a/som/som.ogg', 'a/som/som_0_2000.ogg', 'a/som/som.ogg.1234.tmp', 'a/som/som_0_2000.ogg.99.tmp',
    ];
    const FICA = [
      'a/live.json', 'a/original.mp4', 'a/som.ogg', 'a/som/notas.txt', 'a/som/som da festa.ogg',
      'a/som/som.ogg.tmp', 'a/transcricao/palavras_abcdefabcdef.json',
      'a/transcricao/trabalho_abcdefabcdef.json', 'a/cortes/01_x/video.mp4', 'a/cortes/01_x/corte.json',
      'meu_video.mp4',
    ];
    criarEmLives(dados, [...REFAZ_DE_GRACA, ...FICA]);

    await limpar(dados, ['--escopos=lives', CONFIRMAR]);

    assert.deepEqual(arvore(path.join(dados, 'lives')), [...FICA].sort());
  });

  test('T61-15: a limpeza nao segue atalho de live nem de pasta som', async () => {
    const dados = novaPastaDeDados();
    const deFora = ['live_de_fora/som/som.ogg', 'som_de_fora/som.ogg'].map((n) => path.join(dados, 'fora', n));
    for (const arquivo of deFora) {
      mkdirSync(path.dirname(arquivo), { recursive: true });
      writeFileSync(arquivo, 'x');
    }
    criarEmLives(dados, ['b/live.json']);
    symlinkSync(path.join(dados, 'fora', 'live_de_fora'), path.join(dados, 'lives', 'atalho'), 'junction');
    symlinkSync(path.join(dados, 'fora', 'som_de_fora'), path.join(dados, 'lives', 'b', 'som'), 'junction');

    await limpar(dados, ['--escopos=lives', CONFIRMAR]);

    assert.deepEqual(deFora.filter((arquivo) => !existsSync(arquivo)), []);
  });

  for (const escopos of ['inexistente', 'gravacoes', 'lives,inexistente']) {
    test(`T61-15: limpar --escopos=${escopos} e erro e nada e apagado`, async () => {
      const dados = novaPastaDeDados();
      const [som] = criarEmLives(dados, ['a/som/som.ogg', 'a/live.json']);

      const execucao = await cli(dados, ['limpar', `--escopos=${escopos}`, CONFIRMAR]);

      assert.notEqual(execucao.codigo, 0, execucao.stdout);
      assert.match(execucao.stdout + execucao.stderr, new RegExp(escopos.split(',').at(-1)!));
      assert.ok(existsSync(som));
    });
  }
});

/** Põe um arquivo `lives/<nome>/...` de um byte, depois da trava. */
function criarEmLives(dados: string, nomes: string[]): string[] {
  assertLivesNaPastaDeDados(dados);
  return nomes.map((nome) => {
    const arquivo = path.join(dados, 'lives', nome);
    mkdirSync(path.dirname(arquivo), { recursive: true });
    writeFileSync(arquivo, 'x');
    return arquivo;
  });
}

async function limpar(dados: string, args: readonly string[]): Promise<void> {
  const execucao = await cli(dados, ['limpar', ...args]);
  assert.equal(execucao.codigo, 0, execucao.stdout + execucao.stderr);
}

/** Guarda a mídia pelo `live-guardar` e devolve a pasta que ele criou. */
async function guardar(nomeDaMidia: string): Promise<LiveDeTeste> {
  const raiz = novaPastaDeDados();
  const entrada = path.join(raiz, 'input', 'lives', nomeDaMidia);
  mkdirSync(path.dirname(entrada), { recursive: true });
  copyFileSync(midia(nomeDaMidia), entrada);
  const execucao = await cli(raiz, ['live-guardar', `--arquivo=${entrada}`, '--dono=teste', '--json']);
  assert.equal(execucao.codigo, 0, execucao.stdout + execucao.stderr);
  const [nome] = readdirSync(path.join(raiz, 'lives')).filter((n) => !n.startsWith('.'));
  const pasta = path.join(raiz, 'lives', nome);
  const ficha = JSON.parse(readFileSync(path.join(pasta, 'live.json'), 'utf-8'));
  return { raiz, nome, pasta, original: path.join(pasta, ficha.original), ficha };
}

function assertSemCaminhoDeFora({ raiz, pasta }: LiveDeTeste): void {
  if (!existsSync(pasta)) return;
  for (const nome of arvore(pasta).filter((n) => n.endsWith('.json'))) {
    const texto = readFileSync(path.join(pasta, nome), 'utf-8');
    assert.ok(!texto.includes(path.basename(raiz)), `${nome} guarda caminho de fora: ${texto}`);
  }
}

/** Trava: a limpeza só roda se DIR_LIVES segue a pasta temporária, nunca a do repositório. */
function assertLivesNaPastaDeDados(dados: string): void {
  const codigo = "import('./engine/caminhos.ts').then((c) => process.stdout.write(String(c.DIR_LIVES)))";
  const r = spawnSync(process.execPath, ['-e', codigo],
    { cwd: REPOSITORIO, env: ambienteDoFilho({ HS_RAIZ_DADOS: dados }), encoding: 'utf-8' });
  assert.equal(r.stdout, path.join(dados, 'lives'), r.stderr);
}
