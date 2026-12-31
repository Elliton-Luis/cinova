// T58 comp. 1 a 5, 10, 11, 13 a 16 e a Prova.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync, realpathSync, renameSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { criarAudioTranscrever } from '../cabine/ferramentas/audio_transcrever.ts';
import { PASTA_DADOS_TESTE } from './ambiente_isolado.ts';
import {
  CHAVE, conferirCerto, copiarPara, criarAudio, guardadas, idDaLive, LIVES, marcas, pastaDaLive, ponto, refazerSom,
  subirServidor, textoGravado, transcrever,
} from './audio_transcrever_de_teste.ts';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const PRAZO = { timeout: 60_000 };
const REPOSITORIO = path.resolve(import.meta.dirname, '..');
const lerPalavras = (arquivo: string) => JSON.parse(readFileSync(arquivo, 'utf-8'));

const FERRAMENTA = criarAudioTranscrever({
  enderecoBase: 'http://127.0.0.1:1/v2', lerChave: () => undefined, esperar: async () => {}, agora: () => 0,
});

test('Entrada: audio obrigatorio, idioma pt, enviar desligado e gasta', () => {
  const por = Object.fromEntries(FERRAMENTA.parametros.map((p) => [p.nome, p]));

  assert.equal(FERRAMENTA.nome, 'audio-transcrever');
  assert.equal(FERRAMENTA.gasta, true);
  assert.deepEqual(Object.keys(por).sort(), ['audio', 'enviar', 'idioma']);
  assert.equal(por.audio!.obrigatorio, true);
  assert.equal(por.idioma!.padrao, 'pt');
  assert.equal(por.enviar!.tipo, 'sim_nao');
  assert.ok(!por.enviar!.padrao);
});

const FORA = {
  'um ogg fora de lives': (a: string) => copiarPara(a, path.join(PASTA_DADOS_TESTE, 'input', 'x', 'som', 'som.ogg')),
  'o video dentro de som/': (a: string) => copiarPara(a, path.join(path.dirname(a), 'video.mp4')),
  'outro nome de audio': (a: string) => copiarPara(a, path.join(path.dirname(a), 'entrevista.ogg')),
  'trecho com nome errado': (a: string) => copiarPara(a, path.join(path.dirname(a), 'som_1_2_3.ogg')),
  'som.ogg solto em lives': (a: string) => copiarPara(a, path.join(LIVES, 'som.ogg')),
  'som.ogg na raiz da live': (a: string) => copiarPara(a, path.join(pastaDaLive(a), 'som.ogg')),
  'som.ogg numa subpasta de som': (a: string) => copiarPara(a, path.join(path.dirname(a), 'sub', 'som.ogg')),
  'o caminho antigo de gravacoes': (a: string) => copiarPara(a, path.join(PASTA_DADOS_TESTE, 'gravacoes', idDaLive(a), 'som.ogg')),
};

for (const [caso, criar] of Object.entries(FORA)) {
  test(`comp. 1: ${caso} da audio_invalido, sem rede e com o comando de audio-extrair`, PRAZO, async () => {
    const audio = criar(criarAudio());
    const s = await subirServidor();

    const r = await transcrever(s.base, audio);

    assert.equal(r.erro, 'audio_invalido', r.stdout);
    assert.match(r.stdout, /audio-extrair/);
    assert.equal(s.pedidos.length, 0);
  });
}

const VIDEOS = {
  'um video mp4': ['-c:v', 'mpeg4', '-c:a', 'aac', '-f', 'mp4'],
  'um Ogg com imagem': ['-c:v', 'libtheora', '-c:a', 'libopus', '-f', 'ogg'],
};

for (const [caso, formato] of Object.entries(VIDEOS)) {
  for (const extras of [['--enviar'], []]) {
    test(`comp. 1: ${caso} com o nome som.ogg da audio_invalido e nada sai do PC ${extras.join('')}`, PRAZO, async () => {
      const audio = criarAudio();
      ffmpeg(['-f', 'lavfi', '-i', 'testsrc=size=64x64:duration=1', '-f', 'lavfi', '-i', 'sine=duration=1', '-shortest', ...formato, audio]);
      const s = await subirServidor();

      const r = await transcrever(s.base, audio, extras);

      assert.equal(r.erro, 'audio_invalido', r.stdout);
      assert.equal(s.pedidos.length, 0);
      assert.deepEqual(marcas(audio), []);
    });
  }
}

test('comp. 3: sem --enviar nao ha rede nem chave, e o proximo comando traz --enviar', PRAZO, async () => {
  const audio = criarAudio('som.ogg', 90);
  const s = await subirServidor();

  const r = await transcrever(s.base, audio, [], null);

  const resultado = conferirCerto(r);
  assert.equal(resultado.ja_transcrito, false);
  assert.equal(resultado.pendente, false);
  assert.ok(resultado.minutos >= 1.4 && resultado.minutos <= 2, r.stdout);
  assert.match(r.saida.proximo, /audio-transcrever .*--enviar/);
  assert.ok(r.saida.proximo.includes(realpathSync.native(audio)), r.saida.proximo);
  assert.equal(s.pedidos.length, 0);
  assert.deepEqual(marcas(audio), []);
});

test('comp. 8, 10 e Rede: o envio leva o cabecalho, o arquivo com nome som.ogg e o config', PRAZO, async () => {
  const audio = criarAudio('som_10000_12000.ogg');
  const s = await subirServidor();

  conferirCerto(await transcrever(s.base, audio));

  assert.deepEqual(s.trilha(), [
    'POST /v2/jobs', 'GET /v2/jobs/job-1', 'GET /v2/jobs/job-1/transcript?format=json-v2', 'DELETE /v2/jobs/job-1',
  ]);
  for (const p of s.pedidos) assert.equal(p.cabecalhos.authorization, `Bearer ${CHAVE}`);
  const envio = s.pedidos[0]!;
  assert.match(String(envio.cabecalhos['content-type']), /^multipart\/form-data; boundary=/);
  assert.ok(envio.corpo.includes(readFileSync(audio)), 'o corpo nao traz os bytes do audio');
  const texto = envio.corpo.toString('latin1');
  assert.match(texto, /name="data_file"; filename="som\.ogg"/);
  assert.ok(!texto.includes('som_10000_12000') && !texto.includes(path.basename(pastaDaLive(audio))));
  assert.ok(!texto.includes(idDaLive(audio)));
  assert.ok(!texto.includes(path.basename(PASTA_DADOS_TESTE)));
  const config = texto.match(/name="config"[^\r\n]*\r\n(?:[^\r\n]+\r\n)*\r\n([\s\S]*?)\r\n--/)?.[1];
  assert.deepEqual(JSON.parse(config ?? 'null'), {
    type: 'transcription',
    transcription_config: { language: 'pt', model: 'enhanced', diarization: 'speaker' },
    audio_events_config: { types: ['laughter'] },
  });
});

test('comp. 13, 15 e 16: guarda as palavras, apaga a marca e devolve o resumo', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();

  const r = await transcrever(s.base, audio);

  const resultado = conferirCerto(r);
  const [arquivo, ...sobra] = guardadas(audio);
  assert.equal(sobra.length, 0);
  assert.match(path.basename(arquivo!), /^palavras_[0-9a-f]{12}\.json$/);
  const guardado = lerPalavras(arquivo!);
  assert.ok(guardado.versao !== undefined);
  assert.equal(guardado.idioma, 'pt');
  assert.ok(Math.abs(guardado.duracao_s - 2) < 0.1, String(guardado.duracao_s));
  assert.deepEqual(guardado.palavras, [
    { texto: 'Olá,', de: 0.1, ate: 0.5, pessoa: 1, confianca: 0.98 },
    { texto: 'tudo', de: 0.6, ate: 0.9, pessoa: 2, confianca: 0.7 },
    { texto: 'bem?', de: 0.9, ate: 1.2, pessoa: null, confianca: 0.5 },
    { texto: 'sim', de: 1.3, ate: 1.6, pessoa: 1, confianca: 0.8 },
  ]);
  assert.deepEqual(guardado.risos, [{ de: 1.6, ate: 1.9 }]);
  assert.equal(path.resolve(resultado.palavras), realpathSync.native(arquivo!));
  assert.equal(path.dirname(arquivo!), path.join(pastaDaLive(audio), 'transcricao'));
  assert.ok(!readFileSync(arquivo!, 'utf-8').includes(path.basename(PASTA_DADOS_TESTE)));
  assert.equal(resultado.quantas, 4);
  assert.equal(resultado.pessoas, 2);
  assert.equal(resultado.risos, 1);
  assert.ok(Object.values(resultado).includes('Olá, tudo bem? sim'), r.stdout);
  assert.deepEqual(marcas(audio), []);
  assert.deepEqual(r.saida.avisos, []);
});

test('comp. 13: no trecho, o comeco vem do nome do arquivo e soma nos tempos', PRAZO, async () => {
  const audio = criarAudio('som_10000_12000.ogg');
  const s = await subirServidor();

  conferirCerto(await transcrever(s.base, audio));

  const guardado = lerPalavras(guardadas(audio)[0]!);
  assert.ok(Math.abs(guardado.palavras[0].de - 10.1) < 1e-6 && Math.abs(guardado.palavras[0].ate - 10.5) < 1e-6);
  assert.ok(Math.abs(guardado.risos[0].de - 11.6) < 1e-6 && Math.abs(guardado.risos[0].ate - 11.9) < 1e-6);
});

test('comp. 16: o texto do resultado para em 200 caracteres', PRAZO, async () => {
  const audio = criarAudio();
  const longa = 'a'.repeat(300);
  const s = await subirServidor({
    texto: () => ({ corpo: { results: [{ type: 'word', start_time: 0, end_time: 1, alternatives: [{ content: longa, confidence: 1, speaker: 'S1' }] }, ponto('.', 1)] } }),
  });

  const resultado = conferirCerto(await transcrever(s.base, audio));

  const textos = Object.entries(resultado).filter(([k, v]) => k !== 'palavras' && typeof v === 'string').map(([, v]) => v);
  assert.deepEqual(textos, ['a'.repeat(200)]);
});

test('comp. 16: zero palavras da o aviso sem_fala', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ texto: () => ({ corpo: { results: [] } }) });

  const r = await transcrever(s.base, audio);

  assert.equal(conferirCerto(r).quantas, 0);
  assert.match(r.saida.avisos.join(' '), /sem_fala/);
});

test('comp. 15: falha ao apagar no servico e so aviso', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor({ apagar: () => ({ status: 500 }) });

  const r = await transcrever(s.base, audio);

  conferirCerto(r);
  assert.equal(r.saida.avisos.length, 1, r.stdout);
  assert.equal(guardadas(audio).length, 1);
  assert.deepEqual(marcas(audio), []);
});

for (const extras of [[], ['--enviar']]) {
  test(`comp. 2: palavras guardadas saem sem rede e sem chave ${extras.join('')}`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor();
    const primeira = conferirCerto(await transcrever(s.base, audio));
    const antes = s.pedidos.length;

    const resultado = conferirCerto(await transcrever(s.base, audio, extras, null));

    assert.equal(resultado.repetido, true);
    assert.equal(resultado.palavras, primeira.palavras);
    assert.equal(resultado.quantas, 4);
    assert.equal(s.pedidos.length, antes);
  });
}

test('comp. 14: outro idioma e outra transcricao, com o idioma no config e no arquivo', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();
  conferirCerto(await transcrever(s.base, audio));

  conferirCerto(await transcrever(s.base, audio, ['--idioma=en', '--enviar']));

  assert.equal(s.envios(), 2);
  assert.match(s.pedidos.filter((p) => p.metodo === 'POST')[1]!.corpo.toString('latin1'), /"language":"en"/);
  assert.equal(guardadas(audio).length, 2);
});

test('T61 item 9: a chave muda com o nome do som (o trecho) e com o id da live', PRAZO, async () => {
  const audio = criarAudio('som_1000_3000.ogg');
  const s = await subirServidor();
  conferirCerto(await transcrever(s.base, audio));

  conferirCerto(await transcrever(s.base, copiarPara(audio, path.join(path.dirname(audio), 'som_5000_7000.ogg'))));
  const outraLive = criarAudio('som_1000_3000.ogg');
  copiarPara(audio, outraLive);
  conferirCerto(await transcrever(s.base, outraLive));

  assert.equal(s.envios(), 3);
  assert.equal(guardadas(audio).length, 2);
  assert.ok(!guardadas(audio).map((a) => path.basename(a)).includes(path.basename(guardadas(outraLive)[0]!)));
});

test('T61 item 9: som refeito com outros bytes usa as palavras guardadas, sem envio', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();
  conferirCerto(await transcrever(s.base, audio));
  const antes = readFileSync(audio);
  refazerSom(audio, 999);
  assert.ok(!readFileSync(audio).equals(antes), 'o som refeito devia ter outros bytes');

  const resultado = conferirCerto(await transcrever(s.base, audio));

  assert.equal(resultado.repetido, true);
  assert.equal(s.envios(), 1);
  assert.equal(guardadas(audio).length, 1);
});

test('T61: a pasta da live mudada de nome leva as palavras, sem rede', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();
  conferirCerto(await transcrever(s.base, audio));
  const antes = s.pedidos.length;
  const nova = `${pastaDaLive(audio)}_copiada`;
  renameSync(pastaDaLive(audio), nova);

  const resultado = conferirCerto(await transcrever(s.base, path.join(nova, 'som', 'som.ogg'), ['--enviar'], null));

  assert.equal(resultado.repetido, true);
  assert.equal(path.dirname(path.resolve(resultado.palavras)), realpathSync.native(path.join(nova, 'transcricao')));
  assert.equal(s.pedidos.length, antes);
});

for (const chave of [null, '', '   ']) {
  test(`comp. 11: sem a chave (${JSON.stringify(chave)}) da chave_faltando, sem rede e sem marca`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor();

    const r = await transcrever(s.base, audio, ['--enviar'], chave);
    assert.equal(r.erro, 'chave_faltando', r.stdout);
    assert.equal(s.pedidos.length, 0);
    assert.deepEqual(marcas(audio), []);
  });
}

for (const status of [401, 403]) {
  test(`comp. 11: ${status} na consulta da chave_recusada e nao reenvia`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor({ estado: () => ({ status }) });

    const r = await transcrever(s.base, audio);

    assert.equal(r.erro, 'chave_recusada', r.stdout);
    assert.equal(s.envios(), 1);
    assert.equal(marcas(audio).length, 1);
  });
}

const ECO = { error: `token ${CHAVE} recusado` };
const COM_ECO = {
  'certo': {},
  '400 no envio': { envio: () => ({ status: 400, corpo: ECO }) },
  '401 no envio': { envio: () => ({ status: 401, corpo: ECO }) },
  '500 no envio': { envio: () => ({ status: 500, corpo: ECO }) },
  '201 ilegivel': { envio: () => ({ status: 201, corpo: CHAVE }) },
  '500 na consulta': { estado: () => ({ status: 500, corpo: ECO }) },
  'resultado ilegivel': { texto: () => ({ corpo: `<${CHAVE}>` }) },
  'falha ao apagar': { apagar: () => ({ status: 500, corpo: ECO }) },
};

for (const [caso, roteiro] of Object.entries(COM_ECO)) {
  test(`comp. 11: a chave nao aparece em saida nem arquivo (${caso})`, PRAZO, async () => {
    const audio = criarAudio();
    const s = await subirServidor(roteiro);

    const r = await transcrever(s.base, audio);

    assert.ok(s.envios() === 1, r.stdout);
    assert.ok(!(r.stdout + r.stderr).includes(CHAVE), r.stdout + r.stderr);
    assert.ok(!textoGravado().includes(CHAVE));
  });
}

test('comp. 11: a variavel entra vazia no .env.exemplo e sai antes de chamar outro programa', () => {
  const ler = (arquivo: string) => readFileSync(path.join(REPOSITORIO, arquivo), 'utf-8');

  assert.match(ler('.env.exemplo'), /^#?[ \t]*SPEECHMATICS_API_KEY=[ \t]*\r?$/m);
  assert.match(ler('engine/roteiro/provedores_texto.ts'), /delete env\.SPEECHMATICS_API_KEY/);
});

test('Prova: pelo cli, sem a variavel e sem --enviar, responde sem transcrever', PRAZO, () => {
  const audio = criarAudio();
  const env: NodeJS.ProcessEnv = { ...process.env };
  delete env.SPEECHMATICS_API_KEY;

  const r = spawnSync(process.execPath, ['cabine/cli.ts', 'audio-transcrever', `--audio=${audio}`, '--json'], {
    cwd: REPOSITORIO, env, encoding: 'utf-8', timeout: 30_000,
  });

  assert.equal(r.status, 0, r.stdout + r.stderr);
  const saida = JSON.parse(r.stdout);
  assert.equal(saida.ferramenta, 'audio-transcrever');
  assert.equal(saida.resultado.ja_transcrito, false);
});

for (const idioma of ['PT', 'pt-br', 'portugues do Brasil', 'p', 'port', 'p1', '']) {
  for (const extras of [['--enviar'], []]) {
    test(`Entrada: idioma "${idioma}" da idioma_invalido, sem rede ${extras.join('')}`, PRAZO, async () => {
      const audio = criarAudio();
      const s = await subirServidor();

      const r = await transcrever(s.base, audio, [`--idioma=${idioma}`, ...extras]);

      // Valor vazio e recusado antes, pela validacao da casca.
      assert.equal(r.erro, idioma ? 'idioma_invalido' : 'valor_invalido', r.stdout);
      assert.equal(s.pedidos.length, 0);
      assert.deepEqual(marcas(audio), []);
    });
  }
}

test('Entrada: idioma de tres letras minusculas e aceito', PRAZO, async () => {
  const audio = criarAudio();
  const s = await subirServidor();

  conferirCerto(await transcrever(s.base, audio, ['--idioma=cmn', '--enviar']));

  assert.equal(s.envios(), 1);
});
