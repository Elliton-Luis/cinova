// T61 itens 1 a 6: `live-guardar`, pelo comando real. O original nunca se perde.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawn, spawnSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import {
  copyFileSync, existsSync, lstatSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync, symlinkSync,
  utimesSync, writeFileSync, realpathSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { pathToFileURL } from 'node:url';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const INJETOR = pathToFileURL(path.join(import.meta.dirname, 'live_guardar_falha_de_teste.ts')).href;
const PRAZO = { timeout: 90_000 };
const BASE = realpathSync.native(mkdtempSync(path.join(tmpdir(), 'cinova_live_')));
after(() => rmSync(BASE, { recursive: true, force: true }));
const MIDIA = path.join(BASE, 'midia');
const midia = (nome: string) => path.join(MIDIA, nome);

before(() => {
  mkdirSync(MIDIA);
  const video = (cor: string) => ['-f', 'lavfi', '-i', `color=c=${cor}:s=176x144:r=24:d=2`, '-f', 'lavfi', '-i', 'sine=duration=2', '-shortest'];
  ffmpeg([...video('black'), '-c:v', 'mpeg4', '-c:a', 'aac', midia('a.mp4')]);
  ffmpeg([...video('red'), '-c:v', 'mpeg4', '-c:a', 'aac', midia('b.mp4')]);
  ffmpeg([...video('blue'), '-c:v', 'mpeg2video', '-c:a', 'aac', '-f', 'mpegts', midia('pedaco.ts')]);
});

/** Uma raiz de dados nova, com input/lives/. */
function criarRaiz() {
  const raiz = mkdtempSync(path.join(BASE, 'raiz_'));
  const entrada = path.join(raiz, 'input', 'lives');
  mkdirSync(entrada, { recursive: true });
  const por = (nome: string, origem = midia('a.mp4')) => {
    copyFileSync(origem, path.join(entrada, nome));
    return path.join(entrada, nome);
  };
  return { raiz, entrada, por, lives: path.join(raiz, 'lives') };
}

type Resposta = { codigo: number | null; saida: any; erro?: string; avisos: string; stdout: string; stderr: string };

function cli(raiz: string, args: string[], falha?: string): Promise<Resposta> {
  const injetor = falha ? ['--import', INJETOR] : [];
  const env = { ...process.env, HS_RAIZ_DADOS: raiz, HS_FALHA_DA_MUDANCA: falha ?? '' };
  const filho = spawn(process.execPath, [...injetor, 'cabine/cli.ts', ...args], { cwd: REPOSITORIO, env, timeout: 60_000 });
  let stdout = '';
  let stderr = '';
  filho.stdout.on('data', (t) => (stdout += t));
  filho.stderr.on('data', (t) => (stderr += t));
  return new Promise((ok) => filho.on('close', (codigo) => {
    const saida = stdout.startsWith('{') ? JSON.parse(stdout) : undefined;
    ok({ codigo, saida, erro: saida?.erros?.[0]?.codigo, avisos: (saida?.avisos ?? []).join(' '), stdout, stderr });
  }));
}

const guardar = (raiz: string, arquivo: string, extras: string[] = [], falha?: string) =>
  cli(raiz, ['live-guardar', `--arquivo=${arquivo}`, ...extras, '--json'], falha);

const pastas = (lives: string) =>
  existsSync(lives) ? readdirSync(lives, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort() : [];
const lerFicha = (lives: string, pasta: string) => JSON.parse(readFileSync(path.join(lives, pasta, 'live.json'), 'utf-8'));
const idDe = (arquivo: string) => createHash('sha1').update(readFileSync(arquivo)).digest('hex').slice(0, 12);
const iguais = (a: string, b: string) => existsSync(a) && readFileSync(a).equals(readFileSync(b));

function conferirCerto(r: Resposta) {
  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  assert.equal(r.saida.ok, true);
}

/** Recusa: o arquivo fica, com os mesmos bytes, e nenhuma pasta nasce. */
function conferirRecusa(r: Resposta, arquivo: string, lives: string, original = midia('a.mp4')) {
  assert.notEqual(r.codigo, 0, r.stdout);
  assert.equal(r.saida?.ok, false, r.stdout + r.stderr);
  assert.ok(iguais(arquivo, original), 'o arquivo de entrada mudou ou sumiu');
  assert.deepEqual(pastas(lives), []);
}

const hoje = () => {
  const d = new Date();
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
};

test('item 3 e 6: muda o original para lives/<data>_<nome>/ e grava a ficha, sem caminho de fora', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('Minha Live (1).MP4');

  const r = await guardar(raiz, arquivo, ['--dono=Fulano', '--marca=canal_1']);

  conferirCerto(r);
  assert.ok(!existsSync(arquivo));
  const [pasta, ...sobra] = pastas(lives);
  assert.equal(sobra.length, 0);
  assert.match(pasta!, /^\d{4}[-_]?\d{2}[-_]?\d{2}_[a-z0-9_]+$/);
  assert.equal(pasta!.match(/^\d{4}[-_]?\d{2}[-_]?\d{2}/)![0].replace(/\D/g, ''), hoje());
  assert.match(pasta!, /minha_live/);
  assert.ok(iguais(path.join(lives, pasta!, 'original.mp4'), midia('a.mp4')));
  const ficha = lerFicha(lives, pasta!);
  assert.equal(ficha.id, idDe(midia('a.mp4')));
  assert.equal(ficha.original, 'original.mp4');
  assert.equal(ficha.nome_de_origem, 'Minha Live (1).MP4');
  assert.equal(ficha.dono, 'Fulano');
  assert.equal(ficha.marca, 'canal_1');
  assert.ok(ficha.versao !== undefined);
  const valores = Object.values(ficha);
  for (const esperado of [readFileSync(midia('a.mp4')).length, 176, 144, 24]) assert.ok(valores.includes(esperado), `falta ${esperado}`);
  assert.ok(valores.some((v) => typeof v === 'number' && Math.abs(v - 2) < 0.2), JSON.stringify(ficha));
  const texto = readFileSync(path.join(lives, pasta!, 'live.json'), 'utf-8');
  assert.ok(!texto.includes(path.basename(raiz)) && !texto.includes('input'), texto);
  assert.doesNotMatch(r.avisos, /sem_dono/);
});

test('item 4 e 6: --nome manda no nome da pasta, so com [a-z0-9_]; sem --dono avisa sem_dono', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();

  const r = await guardar(raiz, por('x.mp4'), ['--nome=../Ação Nº 2!']);

  conferirCerto(r);
  assert.match(pastas(lives).join(), /^\d{4}[-_]?\d{2}[-_]?\d{2}_[a-z0-9_]+$/);
  assert.match(pastas(lives)[0]!, /a.*o.*2/);
  assert.ok(!existsSync(path.join(raiz, 'a_o_n_2')));
  assert.match(r.avisos, /sem_dono/);
});

test('item 4: nome ocupado ganha numero e a pasta antiga fica como estava', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4'), ['--nome=jogo']));
  const [primeira] = pastas(lives);
  writeFileSync(path.join(lives, primeira!, 'anotacao.txt'), 'do usuario');

  conferirCerto(await guardar(raiz, por('x.mp4', midia('b.mp4')), ['--nome=jogo']));

  const todas = pastas(lives);
  assert.equal(todas.length, 2);
  const segunda = todas.find((p) => p !== primeira)!;
  assert.match(segunda, /_jogo_?\d+$/);
  assert.ok(iguais(path.join(lives, primeira!, 'original.mp4'), midia('a.mp4')));
  assert.ok(iguais(path.join(lives, segunda, 'original.mp4'), midia('b.mp4')));
  assert.equal(readFileSync(path.join(lives, primeira!, 'anotacao.txt'), 'utf-8'), 'do usuario');
});

test('item 5: o mesmo video de novo devolve a pasta que existe e nao apaga a copia da entrada', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4'), ['--dono=a']));
  const antes = pastas(lives);
  const copia = por('outro_nome.mp4');

  const r = await guardar(raiz, copia, ['--dono=a']);

  conferirCerto(r);
  assert.equal(r.saida.resultado.repetido, true);
  assert.ok(r.stdout.includes(antes[0]!), r.stdout);
  assert.ok(r.saida.avisos.length > 0, r.stdout);
  assert.deepEqual(pastas(lives), antes);
  assert.ok(iguais(copia, midia('a.mp4')));
});

const FORA = {
  'em input/, fora de lives/': (raiz: string) => path.join(raiz, 'input', 'x.mp4'),
  'noutra pasta': (raiz: string) => path.join(raiz, 'x.mp4'),
  'com .. que sai de input/lives/': (raiz: string) => path.join(raiz, 'input', 'lives') + `${path.sep}..${path.sep}y.mp4`,
};

for (const [caso, destino] of Object.entries(FORA)) {
  test(`item 1: arquivo ${caso} da fora_de_input e fica onde esta`, PRAZO, async () => {
    const { raiz, lives } = criarRaiz();
    const arquivo = destino(raiz);
    copyFileSync(midia('a.mp4'), arquivo);

    const r = await guardar(raiz, arquivo);

    conferirRecusa(r, arquivo, lives);
    assert.equal(r.erro, 'fora_de_input', r.stdout);
    assert.match(r.saida.erros[0].como_corrigir, /input[\\/]lives/);
  });
}

const INVALIDOS: Record<string, [string, (entrada: string) => string]> = {
  'texto com nome de video': ['x.mp4', () => 'isto nao e um video'],
  'lista hls': ['x.m3u8', () => '#EXTM3U\n#EXT-X-TARGETDURATION:2\n#EXTINF:2,\npedaco.ts\n#EXT-X-ENDLIST\n'],
  'manifesto dash': ['x.mpd', () => '<?xml version="1.0"?><MPD xmlns="urn:mpeg:dash:schema:mpd:2011" type="static" mediaPresentationDuration="PT2S" profiles="urn:mpeg:dash:profile:isoff-on-demand:2011"><Period><AdaptationSet mimeType="video/mp4"><Representation id="v" bandwidth="1"><BaseURL>pedaco.ts</BaseURL></Representation></AdaptationSet></Period></MPD>'],
  'lista concat': ['x.mp4', () => "ffconcat version 1.0\nfile 'pedaco.ts'\n"],
};

for (const [caso, [nome, conteudo]] of Object.entries(INVALIDOS)) {
  test(`item 2: ${caso} da arquivo_invalido e fica onde esta`, PRAZO, async () => {
    const { raiz, entrada, lives, por } = criarRaiz();
    por('pedaco.ts', midia('pedaco.ts'));
    const arquivo = path.join(entrada, nome);
    writeFileSync(arquivo, conteudo(entrada));
    const copia = midia(`invalido_${nome}`);
    copyFileSync(arquivo, copia);

    const r = await guardar(raiz, arquivo);

    conferirRecusa(r, arquivo, lives, copia);
    assert.equal(r.erro, 'arquivo_invalido', r.stdout);
  });
}

test('item 2: um .ts inteiro e aceito', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();

  conferirCerto(await guardar(raiz, por('x.ts', midia('pedaco.ts'))));

  assert.ok(iguais(path.join(lives, pastas(lives)[0]!, 'original.ts'), midia('pedaco.ts')));
});

test('item 2: .ts em que o tempo volta da tempo_quebrado e fica onde esta', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const um = readFileSync(midia('pedaco.ts'));
  writeFileSync(midia('emendado.ts'), Buffer.concat([um, um]));
  const arquivo = por('x.ts', midia('emendado.ts'));

  const r = await guardar(raiz, arquivo);

  conferirRecusa(r, arquivo, lives, midia('emendado.ts'));
  assert.equal(r.erro, 'tempo_quebrado', r.stdout);
  assert.match(r.saida.erros[0].como_corrigir, /input[\\/]lives/);
});

test('item 2: atalho em input/lives da arquivo_invalido; o atalho e o destino ficam', PRAZO, async () => {
  const { raiz, entrada, lives } = criarRaiz();
  const destino = path.join(raiz, 'video_de_outro_lugar.mp4');
  copyFileSync(midia('a.mp4'), destino);
  const atalho = path.join(entrada, 'atalho.mp4');
  symlinkSync(destino, atalho, 'file');

  const r = await guardar(raiz, atalho);

  conferirRecusa(r, destino, lives);
  assert.equal(r.erro, 'arquivo_invalido', r.stdout);
  assert.ok(lstatSync(atalho).isSymbolicLink());
});

test('item 2: pasta atalho dentro de input/lives nao leva o arquivo de fora', PRAZO, async () => {
  const { raiz, entrada, lives } = criarRaiz();
  const deFora = path.join(raiz, 'acervo');
  mkdirSync(deFora);
  copyFileSync(midia('a.mp4'), path.join(deFora, 'x.mp4'));
  symlinkSync(deFora, path.join(entrada, 'atalho'), 'junction');

  const r = await guardar(raiz, path.join(entrada, 'atalho', 'x.mp4'));

  conferirRecusa(r, path.join(deFora, 'x.mp4'), lives);
});

test('item 2: arquivo que muda durante a leitura da arquivo_em_uso e fica onde esta', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');
  let instante = Date.now() / 1000 - 10_000;
  const mexer = setInterval(() => utimesSync(arquivo, instante, (instante += 1)), 5);

  const r = await guardar(raiz, arquivo);
  clearInterval(mexer);

  conferirRecusa(r, arquivo, lives);
  assert.equal(r.erro, 'arquivo_em_uso', r.stdout);
});

for (const marca of ['..', '../fora', 'a/b', 'Canal Um']) {
  test(`item 6: marca "${marca}" e recusada e o arquivo fica`, PRAZO, async () => {
    const { raiz, lives, por } = criarRaiz();
    const arquivo = por('x.mp4');

    const r = await guardar(raiz, arquivo, [`--marca=${marca}`]);

    conferirRecusa(r, arquivo, lives);
  });
}

for (const original of ['../x.mp4', 'a/b.mp4', 'a\\b.mp4', '..']) {
  test(`item 6: ficha com original "${original}" da live_invalida e o arquivo fica`, PRAZO, async () => {
    const { raiz, lives, por } = criarRaiz();
    conferirCerto(await guardar(raiz, por('x.mp4')));
    const [pasta] = pastas(lives);
    writeFileSync(path.join(lives, pasta!, 'live.json'), JSON.stringify({ ...lerFicha(lives, pasta!), original }));
    const arquivo = por('y.mp4');

    const r = await guardar(raiz, arquivo);

    assert.equal(r.erro, 'live_invalida', r.stdout);
    assert.ok(iguais(arquivo, midia('a.mp4')));
    assert.deepEqual(pastas(lives), [pasta]);
  });
}

test('item 3: se a mudanca falha, a pasta nova sai e o arquivo continua em input/lives/', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');

  const r = await guardar(raiz, arquivo, [], 'recusa');

  assert.match(r.stderr, /falha injetada: rename/);
  conferirRecusa(r, arquivo, lives);
});

test('item 3: lives/ em outro disco: copia inteira, sem parcial, e so entao apaga a origem', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');

  const r = await guardar(raiz, arquivo, [], 'outro_disco');

  assert.match(r.stderr, /falha injetada: rename/);
  conferirCerto(r);
  const [pasta] = pastas(lives);
  assert.deepEqual(readdirSync(path.join(lives, pasta!)).sort(), ['live.json', 'original.mp4']);
  assert.ok(iguais(path.join(lives, pasta!, 'original.mp4'), midia('a.mp4')));
  assert.ok(!existsSync(arquivo));
});

test('item 3: outro disco com copia pela metade: o arquivo fica e a pasta nova sai', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');

  const r = await guardar(raiz, arquivo, [], 'outro_disco_curto');

  assert.match(r.stderr, /falha injetada: copia curta/);
  conferirRecusa(r, arquivo, lives);
});

test('item 3: queda antes de renomear: o original fica, e a chamada seguinte completa a mesma pasta', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');
  const caida = await guardar(raiz, arquivo, ['--nome=jogo'], 'morre');
  assert.equal(caida.codigo, 7, caida.stdout + caida.stderr);
  assert.ok(iguais(arquivo, midia('a.mp4')));
  const antes = pastas(lives);
  assert.equal(antes.length, 1);
  assert.equal(lerFicha(lives, antes[0]!).id, idDe(midia('a.mp4')));

  const r = await guardar(raiz, arquivo, ['--nome=jogo']);

  conferirCerto(r);
  assert.deepEqual(pastas(lives), antes);
  assert.ok(iguais(path.join(lives, antes[0]!, 'original.mp4'), midia('a.mp4')));
  assert.ok(!existsSync(arquivo));
});

test('item 3: queda no meio da copia para outro disco: o original fica, e a chamada seguinte guarda inteiro', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');
  const caida = await guardar(raiz, arquivo, ['--nome=jogo'], 'outro_disco_morre');
  assert.equal(caida.codigo, 7, caida.stdout + caida.stderr);
  assert.ok(iguais(arquivo, midia('a.mp4')));

  const r = await guardar(raiz, arquivo, ['--nome=jogo']);

  conferirCerto(r);
  assert.equal(pastas(lives).length, 1);
  assert.ok(iguais(path.join(lives, pastas(lives)[0]!, 'original.mp4'), midia('a.mp4')));
  assert.ok(!existsSync(arquivo));
});

test('item 3: dois comandos juntos sobre o mesmo arquivo dao uma pasta so, com o original inteiro', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const arquivo = por('x.mp4');

  const respostas = await Promise.all([guardar(raiz, arquivo, [], 'devagar'), guardar(raiz, arquivo, [], 'devagar')]);

  const texto = respostas.map((r) => r.stdout + r.stderr).join('\n');
  assert.ok(respostas.some((r) => r.codigo === 0), texto);
  assert.equal(pastas(lives).length, 1, texto);
  assert.ok(iguais(path.join(lives, pastas(lives)[0]!, 'original.mp4'), midia('a.mp4')), texto);
});

test('item 3 e 4: dois comandos juntos com o mesmo nome dao duas pastas, cada uma com o seu original', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  const um = por('um.mp4');
  const dois = por('dois.mp4', midia('b.mp4'));

  const respostas = await Promise.all([
    guardar(raiz, um, ['--nome=jogo'], 'devagar'),
    guardar(raiz, dois, ['--nome=jogo'], 'devagar'),
  ]);

  respostas.forEach(conferirCerto);
  const ids = pastas(lives).map((p) => idDe(path.join(lives, p, 'original.mp4')));
  assert.deepEqual(ids.sort(), [idDe(midia('a.mp4')), idDe(midia('b.mp4'))].sort());
  for (const p of pastas(lives)) assert.equal(lerFicha(lives, p).id, idDe(path.join(lives, p, 'original.mp4')));
});

test('item 1: criar nao le input/lives/', PRAZO, async () => {
  const { raiz, por } = criarRaiz();
  const arquivo = por('x.mp4');

  const r = await cli(raiz, ['criar', '--perfil=colagem_editorial', '--tema=assunto de teste']);

  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  assert.ok(iguais(arquivo, midia('a.mp4')));
});

test('item 1: nenhum escopo de limpar apaga input/lives/', PRAZO, async () => {
  const { raiz, por } = criarRaiz();
  const arquivo = por('x.mp4');
  writeFileSync(path.join(raiz, 'input', 'roteiro_solto.txt'), 'x');
  const escopos = 'intermediarios,assets_baixados,projetos_e_outputs,configuracoes,lives';

  const r = await cli(raiz, ['limpar', `--escopos=${escopos}`, '--confirmar=CONFIRMAR_LIMPEZA']);

  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  assert.ok(iguais(arquivo, midia('a.mp4')));
  // Controle: a limpeza rodou e apagou o resto de input/.
  assert.ok(!existsSync(path.join(raiz, 'input', 'roteiro_solto.txt')));
});

test('item 5: repetido com --dono e --marca atualiza a ficha sem mexer no original', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4')));
  const [pasta] = pastas(lives);
  const original = path.join(lives, pasta!, 'original.mp4');
  const antes = statSync(original);
  const copia = por('x.mp4');

  const r = await guardar(raiz, copia, ['--dono=Beltrano', '--marca=canal_2']);

  conferirCerto(r);
  assert.equal(r.saida.resultado.repetido, true);
  assert.equal(lerFicha(lives, pasta!).dono, 'Beltrano');
  assert.equal(lerFicha(lives, pasta!).marca, 'canal_2');
  assert.equal(lerFicha(lives, pasta!).id, idDe(midia('a.mp4')));
  assert.doesNotMatch(r.avisos, /sem_dono/);
  assert.deepEqual(pastas(lives), [pasta]);
  assert.ok(iguais(original, midia('a.mp4')));
  assert.equal(statSync(original).mtimeMs, antes.mtimeMs);
  assert.ok(iguais(copia, midia('a.mp4')));
});

test('item 5: repetido sem --dono nem --marca nao apaga o que a ficha ja tem', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4'), ['--dono=Beltrano', '--marca=canal_2']));

  conferirCerto(await guardar(raiz, por('x.mp4')));

  const ficha = lerFicha(lives, pastas(lives)[0]!);
  assert.equal(ficha.dono, 'Beltrano');
  assert.equal(ficha.marca, 'canal_2');
});

/** Um projeto que espera o audio de fora, na raiz dada. */
async function criarProjetoSemAudio(raiz: string): Promise<string> {
  const r = await cli(raiz, ['criar', '--perfil=colagem_editorial', '--tema=assunto de teste', '--modo-voz=externo']);
  const id = r.stdout.match(/Projeto criado: (\S+)/)?.[1];
  assert.ok(id, r.stdout + r.stderr);
  return id;
}

const DENTRO_DE_LIVES = {
  'o caminho direto': (entrada: string) => path.join(entrada, 'x.wav'),
  'um caminho com ..': (entrada: string) => `${entrada}${path.sep}..${path.sep}lives${path.sep}x.wav`,
  'uma subpasta': (entrada: string) => path.join(entrada, 'sub', 'x.wav'),
};

for (const [caso, destino] of Object.entries(DENTRO_DE_LIVES)) {
  test(`item 1: anexar-audio recusa input/lives/ por ${caso}, e o arquivo fica`, PRAZO, async () => {
    const { raiz, entrada } = criarRaiz();
    const id = await criarProjetoSemAudio(raiz);
    const arquivo = destino(entrada);
    mkdirSync(path.dirname(arquivo), { recursive: true });
    ffmpeg(['-f', 'lavfi', '-i', 'sine=duration=1', arquivo]);
    const antes = readFileSync(arquivo);

    const r = await cli(raiz, ['anexar-audio', id, arquivo]);

    assert.notEqual(r.codigo, 0, r.stdout + r.stderr);
    assert.match(r.stdout + r.stderr, /input[\\/]lives/);
    assert.ok(readFileSync(arquivo).equals(antes));
  });
}

test('item 1: anexar-audio continua a aceitar um audio de input/', PRAZO, async () => {
  const { raiz } = criarRaiz();
  const id = await criarProjetoSemAudio(raiz);
  const arquivo = path.join(raiz, 'input', 'x.wav');
  ffmpeg(['-f', 'lavfi', '-i', 'sine=duration=1', arquivo]);

  const r = await cli(raiz, ['anexar-audio', id, arquivo]);

  assert.equal(r.codigo, 0, r.stdout + r.stderr);
});

for (const desvio of [0.001, -0.001]) {
  test(`item 7: trecho sem ate_s usa a duracao da ficha, que difere ${desvio} s da medida`, PRAZO, async () => {
    const { raiz, lives, por } = criarRaiz();
    conferirCerto(await guardar(raiz, por('x.mp4')));
    const [pasta] = pastas(lives);
    const ficha = lerFicha(lives, pasta!);
    const duracao_s = Math.round((ficha.duracao_s + desvio) * 1000) / 1000;
    writeFileSync(path.join(lives, pasta!, 'live.json'), JSON.stringify({ ...ficha, duracao_s }));

    const r = await cli(raiz, ['audio-extrair', `--live=${pasta}`, '--de_s=0.5', '--json']);

    conferirCerto(r);
    assert.deepEqual(readdirSync(path.join(lives, pasta!, 'som')), [`som_500_${Math.round(duracao_s * 1000)}.ogg`]);
  });
}

/** Guarda uma live sem dono e devolve a pasta, o original e o aviso. */
async function guardarSemDono() {
  const { raiz, lives, por } = criarRaiz();
  const r = await guardar(raiz, por('x.mp4'));
  conferirCerto(r);
  const [pasta] = pastas(lives);
  const dir = path.join(lives, pasta!);
  const aviso: string = r.saida.avisos.find((a: string) => a.includes('sem_dono'));
  return { raiz, lives, pasta: pasta!, dir, original: path.join(dir, 'original.mp4'), aviso };
}

test('item 5: --arquivo com o original ja guardado e --dono atualiza so a ficha', PRAZO, async () => {
  const { raiz, lives, pasta, dir, original } = await guardarSemDono();
  const ficha = lerFicha(lives, pasta);
  const antes = statSync(original);
  const conteudo = readdirSync(dir).sort();

  const r = await guardar(raiz, original, ['--dono=Beltrano']);

  conferirCerto(r);
  assert.deepEqual(lerFicha(lives, pasta), { ...ficha, dono: 'Beltrano' });
  assert.deepEqual(pastas(lives), [pasta]);
  assert.deepEqual(readdirSync(dir).sort(), conteudo);
  assert.ok(iguais(original, midia('a.mp4')));
  assert.equal(statSync(original).mtimeMs, antes.mtimeMs);
});

test('item 5: o comando do aviso sem_dono, executado como veio, grava o dono', PRAZO, async () => {
  const { raiz, lives, pasta, original, aviso } = await guardarSemDono();
  const comando = aviso.match(/cli -- live-guardar (.*)$/)?.[1];
  assert.ok(comando, `o aviso nao traz o comando: ${aviso}`);
  const args = [...comando.matchAll(/(--[a-z_]+)=(?:"([^"]*)"|(\S+))/g)].map((m) => `${m[1]}=${m[2] ?? m[3]}`);
  // Unica troca: o lugar do nome, que o usuario informa.
  const comNome = args.map((a) => (a.startsWith('--dono=') ? '--dono=Beltrano' : a));
  assert.ok(comNome.includes('--dono=Beltrano'), aviso);

  const r = await cli(raiz, ['live-guardar', ...comNome, '--json']);

  conferirCerto(r);
  assert.equal(lerFicha(lives, pasta).dono, 'Beltrano');
  assert.ok(iguais(original, midia('a.mp4')));
  assert.deepEqual(pastas(lives), [pasta]);
});

const DENTRO_DA_LIVE = {
  'outro video na pasta': ['outro.mp4', 'b.mp4'],
  'copia do original com outro nome': ['copia.mp4', 'a.mp4'],
  'um video em cortes/': ['cortes/01_x/video.mp4', 'b.mp4'],
  'um video com o nome do original numa subpasta': ['cortes/original.mp4', 'a.mp4'],
};

for (const [caso, [nome, origem]] of Object.entries(DENTRO_DA_LIVE)) {
  test(`item 5: ${caso} da live e recusado, e nada muda`, PRAZO, async () => {
    const { raiz, lives, pasta, dir, original } = await guardarSemDono();
    const arquivo = path.join(dir, nome!);
    mkdirSync(path.dirname(arquivo), { recursive: true });
    copyFileSync(midia(origem!), arquivo);
    const ficha = readFileSync(path.join(dir, 'live.json'), 'utf-8');

    const r = await guardar(raiz, arquivo, ['--dono=Beltrano']);

    assert.notEqual(r.codigo, 0, r.stdout);
    assert.equal(r.saida?.ok, false, r.stdout + r.stderr);
    assert.ok(iguais(arquivo, midia(origem!)));
    assert.ok(iguais(original, midia('a.mp4')));
    assert.equal(readFileSync(path.join(dir, 'live.json'), 'utf-8'), ficha);
    assert.deepEqual(pastas(lives), [pasta]);
  });
}

test('item 6: o original de uma pasta com live.json invalido da live_invalida, e nada muda', PRAZO, async () => {
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4')));
  const [pasta] = pastas(lives);
  const ficha = path.join(lives, pasta!, 'live.json');
  writeFileSync(ficha, JSON.stringify({ ...lerFicha(lives, pasta!), marca: '..' }));
  const antes = readFileSync(ficha, 'utf-8');
  const original = path.join(lives, pasta!, 'original.mp4');

  const r = await guardar(raiz, original, ['--dono=Beltrano']);

  assert.equal(r.erro, 'live_invalida', r.stdout);
  assert.ok(iguais(original, midia('a.mp4')));
  assert.equal(readFileSync(ficha, 'utf-8'), antes);
});

test('item 3: o parcial de um processo morto sai na limpeza das lives, e o de um vivo fica', PRAZO, async () => {
  const { raiz, lives } = criarRaiz();
  mkdirSync(lives, { recursive: true });
  const morto = spawnSync(process.execPath, ['-e', '']).pid;
  const parcial = (pid: number) => path.join(lives, `.parcial_0123456789ab.${pid}.tmp`);
  const outro = path.join(lives, '.parcial_meu.tmp');
  for (const arquivo of [parcial(morto), parcial(process.pid), outro]) writeFileSync(arquivo, 'x');

  const r = await cli(raiz, ['limpar', '--escopos=lives', '--confirmar=CONFIRMAR_LIMPEZA']);

  assert.equal(r.codigo, 0, r.stdout + r.stderr);
  assert.deepEqual([parcial(morto), parcial(process.pid), outro].map((a) => existsSync(a)), [false, true, true]);
});

/** O nome curto (8.3) de um caminho do Windows. O mesmo caminho, se o disco não gera nomes curtos. */
function nomeCurto(caminho: string): string {
  const r = spawnSync('cmd', ['/d', '/c', `for %I in ("${caminho}") do @echo %~sI`],
    { encoding: 'utf-8', windowsVerbatimArguments: true });
  return r.stdout.trim();
}

test('item 8: raiz em nome curto do Windows e som em nome longo sao a mesma live', PRAZO, async (t) => {
  if (process.platform !== 'win32') return t.skip('nome 8.3 só existe no Windows');
  const { raiz, lives, por } = criarRaiz();
  conferirCerto(await guardar(raiz, por('x.mp4')));
  const curta = nomeCurto(raiz);
  if (curta.toLowerCase() === realpathSync.native(raiz).toLowerCase()) return t.skip('o disco não gera nomes 8.3');
  const [pasta] = pastas(lives);
  const extraido = await cli(raiz, ['audio-extrair', `--live=${pasta}`, '--json']);
  conferirCerto(extraido);

  const som = realpathSync.native(extraido.saida.resultado.audio);
  const r = await cli(curta, ['audio-transcrever', `--audio=${som}`, '--json']);

  conferirCerto(r);
});
