// T59: o vídeo que sai do comando real: sincronia, silêncio, pico, tempo, volume e metadados.
import {
  achar, assertPerto, colorido, cortarComSucesso, entradas, gravar, H264, lerQuadros, lerSom, medirVolume, midia,
  montarVideo, palavra, pixel, sondar, temAviso, type Palavra, type Quadro, type Video,
} from './corte_de_teste.ts';
import assert from 'node:assert/strict';
import { mkdtempSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { before, describe, test } from 'node:test';
import { ffmpeg } from './ffmpeg_de_teste.ts';

const claro = (q: Quadro) => Math.min(...pixel(q, 135, 240)) > 200;
const quadrosClaros = (quadros: Quadro[]) => quadros.flatMap((q, i) => (claro(q) ? [i] : []));
const inicios = (indices: number[]) => indices.filter((q, i) => i === 0 || q > indices[i - 1]! + 1);

/** Quadros (30/s) em que um tom começa depois de 0,1 s calado. */
function iniciosDosTons(video: string): number[] {
  const som = lerSom(video);
  const limiar = som.reduce((m, a) => Math.max(m, Math.abs(a)), 0) * 0.3;
  const achados: number[] = [];
  let ultima = -48_000;
  som.forEach((amostra, i) => {
    if (Math.abs(amostra) < limiar) return;
    if (i - ultima > 4800) achados.push((i / 48_000) * 30);
    ultima = i;
  });
  return achados;
}

/** Cor média da palavra em destaque na faixa da legenda, ou null. */
function destaque(q: Quadro): number[] | null {
  const achados = achar(q, [0, 325, 270, 385], colorido);
  if (achados.length < 15) return null;
  return [0, 1, 2].map((i) => achados.reduce((s, a) => s + a[2][i]!, 0) / achados.length);
}
const mesmaCor = (a: number[] | null, b: number[] | null) =>
  a !== null && b !== null && Math.hypot(...a.map((v, i) => v - b[i]!)) < 40;

// ---------------------------------------------------------------- clarão, bipe e palavra juntos

const PONTOS = [1, 4, 7];
const COM_CLAROES: Video = {
  duracao: 9, claroes: [[30, 35], [120, 125], [210, 215]], sons: PONTOS.map((s) => [s, s + 0.2, 0.5]),
};
const FALAS = PONTOS.map((s, i) => palavra(['UUUU', 'DDDD', 'TTTT'][i]!, s, s + 0.4, i + 1));

const VARIANTES: [string, () => string][] = [
  ['taxa fixa em mp4', () => montarVideo('fixo.mp4', COM_CLAROES)],
  ['taxa variavel', () => {
    const fixo = entradas(COM_CLAROES);
    // Um quadro a cada 5, menos em volta dos clarões.
    fixo[fixo.length - 1] += ",select='not(mod(n\\,5))+between(mod(n\\,90)\\,29\\,37)'";
    ffmpeg([...fixo, '-fps_mode', 'vfr', ...H264, midia('variavel.mp4')]);
    return midia('variavel.mp4');
  }],
  ['.ts', () => montarVideo('fluxo.ts', COM_CLAROES, ['-c:v', 'mpeg2video', '-q:v', '3', '-c:a', 'aac'])],
];

describe('T59 sincronia', () => {
  for (const [nome, montar] of VARIANTES) {
    test(`comp. 4, 5 e 6: clarao, bipe e palavra continuam juntos em ${nome}`, async () => {
      const saida = await cortarComSucesso(await gravar(montar(), FALAS));
      const quadros = lerQuadros(saida.video);

      const claroes = inicios(quadrosClaros(quadros));
      const tons = iniciosDosTons(saida.video);
      assert.equal(claroes.length, 3, `clarões em ${claroes}`);
      assert.equal(tons.length, 3, `bipes em ${tons}`);
      claroes.forEach((quadro, i) => {
        assertPerto(quadro, [6, 24, 42][i]!, 2, `clarão ${i + 1}`);
        assertPerto(tons[i]!, quadro, 1.05, `bipe ${i + 1}`);
      });
      const cores = claroes.map((q) => destaque(quadros[q + 3]!));
      claroes.forEach((q, i) => {
        assert.ok(cores[i], `a palavra ${i + 1} não acendeu`);
        assert.ok(mesmaCor(destaque(quadros[q + 1]!), cores[i]!), `palavra ${i + 1} atrasada`);
        assert.ok(!mesmaCor(destaque(quadros[q - 2]!), cores[i]!), `palavra ${i + 1} adiantada`);
      });
      assertPerto(quadros.length, 60, 3, 'quadros');
      assertPerto(lerSom(saida.video).length / 48_000, quadros.length / 30, 0.055, 'som e imagem');
      assertPerto(saida.resultado.duracao_s, quadros.length / 30, 0.05, 'duracao_s');
      assert.equal(saida.resultado.pessoas, 3);
      assert.ok(temAviso(saida, 'duracao'), JSON.stringify(saida.avisos));
      assert.ok(temAviso(saida, 'Ninguém assistiu a este vídeo.'), JSON.stringify(saida.avisos));
    });
  }
});

// ---------------------------------------------------------------- grito, riso e trecho

describe('T59 o que fica', () => {
  test('comp. 2 e 3: grito sem palavra e riso no fim continuam, e o resto do silencio sai', async () => {
    const original = montarVideo('grito.mp4', {
      duracao: 9, claroes: [[120, 149], [240, 254]],
      // palavra, som comprido no volume da fala, grito e estalo curto
      sons: [[1, 2, 0.08], [2.4, 3.1, 0.08], [4, 5, 0.8], [6, 6.2, 0.8]],
    });
    const gravacao = await gravar(original, [palavra('FALA', 1, 2)], [{ de: 8, ate: 8.5 }]);

    const saida = await cortarComSucesso(gravacao);

    const quadros = lerQuadros(saida.video);
    const claros = quadrosClaros(quadros);
    assert.equal(inicios(claros).length, 2, `clarões em ${inicios(claros)}`);
    assertPerto(claros.length, 45, 3, 'quadros do grito e do riso');
    assert.ok(claros.at(-1)! >= quadros.length - 10, 'o riso não está no fim');
    assertPerto(saida.resultado.duracao_s, 4.5, 0.15, 'duracao_s');
    assertPerto(saida.resultado.cortado_s, 3.4, 0.25, 'cortado_s');
  });

  test('entrada e comp. 1: de_s e ate_s valem no tempo do original, e a palavra de meio fora nao aparece', async () => {
    const original = montarVideo('janela.mp4', { duracao: 9, claroes: [[120, 125]], sons: [[4, 4.2, 0.5]] });
    const gravacao = await gravar(original, [palavra('DENTRO', 4, 4.4, 1), palavra('FORA', 4.45, 5.45, 2)]);

    const saida = await cortarComSucesso(gravacao, 'OI', ['--de_s=3.8', '--ate_s=4.6']);

    const quadros = lerQuadros(saida.video);
    assertPerto(saida.resultado.duracao_s, 0.8, 0.1, 'duracao_s');
    assertPerto(quadrosClaros(quadros)[0]!, 6, 1, 'clarão');
    assert.equal(saida.resultado.pessoas, 1);
    const cores = quadros.map(destaque).filter((c) => c !== null);
    assert.ok(cores.every((c) => mesmaCor(c, cores[0]!)), 'a palavra de fora acendeu');
  });
});

// ---------------------------------------------------------------- vídeo longo: trechos, volume, arquivo

describe('T59 video longo com 120 trechos', () => {
  const PALAVRAS: Palavra[] = Array.from({ length: 120 }, (_, i) => palavra('OI', i * 0.9 + 0.3, i * 0.9 + 0.4));
  let saida: Awaited<ReturnType<typeof cortarComSucesso>>;
  let temporaria: string;

  before(async () => {
    const original = midia('longo.mkv');
    ffmpeg(['-f', 'lavfi', '-i', 'testsrc2=s=64x36:r=30:d=108', '-f', 'lavfi', '-i', "aevalsrc='0.03*sin(2*PI*500*t)':s=48000:d=108",
      '-metadata', 'title=TITULO_SECRETO', '-metadata', 'artist=AUTOR_SECRETO', ...H264, original]);
    const gravacao = await gravar(original, PALAVRAS);
    temporaria = mkdtempSync(path.join(gravacao.dados, 'temporaria_'));
    saida = await cortarComSucesso(gravacao, 'OI', [], { TEMP: temporaria, TMP: temporaria, TMPDIR: temporaria });
  });

  const fluxo = (tipo: string) => sondar(saida.video).streams.find((f: { codec_type: string }) => f.codec_type === tipo);

  test('comp. 5 e 7: mais de 100 trechos saem em 1080x1920 a 30 quadros por segundo', () => {
    const video = fluxo('video');

    assert.deepEqual([video.width, video.height, video.r_frame_rate, video.avg_frame_rate], [1080, 1920, '30/1', '30/1']);
    // 120 palavras de 0,1 s, 119 silêncios de 0,2 s e 0,2 s de margem em cada ponta
    assertPerto(saida.resultado.duracao_s, 36.2, 1.5, 'duracao_s');
    assertPerto(Number(video.nb_read_packets) / 30, saida.resultado.duracao_s, 0.05, 'quadros');
    assertPerto(lerSom(saida.video).length / 48_000, Number(video.nb_read_packets) / 30, 0.055, 'som e imagem');
  });

  test('comp. 7 e 17: de 15 a 60 s nao ha aviso de duracao, e o progresso sai no stderr', () => {
    assert.ok(!temAviso(saida, 'duracao'), JSON.stringify(saida.avisos));
    assert.match(saida.stderr, /progresso \d+%/);
    assert.equal(saida.stdout.trim().split('\n').length, 1);
  });

  test('comp. 15 e 17: o MP4 tem -14 LUFS, pico ate -1 dBTP e som de 48 kHz', () => {
    const medido = medirVolume(saida.video);

    assertPerto(medido.lufs, -14, 1, 'LUFS');
    assert.ok(medido.pico <= -1, `pico ${medido.pico}`);
    assertPerto(saida.resultado.lufs, medido.lufs, 0.5, 'lufs');
    assertPerto(saida.resultado.pico_dbtp, medido.pico, 0.5, 'pico_dbtp');
    assert.equal(fluxo('audio').sample_rate, '48000');
    assert.ok(!temAviso(saida, 'volume'), JSON.stringify(saida.avisos));
  });

  test('comp. 16: o MP4 nao leva dado do original, e so ele fica na pasta', () => {
    const bytes = readFileSync(saida.video);

    assert.deepEqual(['TITULO_SECRETO', 'AUTOR_SECRETO', 'longo.mkv'].filter((s) => bytes.includes(s)), []);
    assert.deepEqual(sondar(saida.video).chapters, []);
    assert.equal(path.basename(saida.video), 'video.mp4');
    assert.deepEqual(readdirSync(path.dirname(saida.video)).sort(), ['corte.json', 'video.mp4']);
    assert.ok(statSync(saida.video).size > 0);
  });

  test('comp. 16: a pasta temporaria fica vazia no fim', () => {
    assert.deepEqual(readdirSync(temporaria), []);
  });
});

test('T59 comp. 15: som mudo nao chega a -14 LUFS e da o aviso volume', async () => {
  const original = montarVideo('mudo.mp4', { duracao: 3 });

  const saida = await cortarComSucesso(await gravar(original, [palavra('OI', 1, 1.5)]));

  assert.ok(temAviso(saida, 'volume'), JSON.stringify(saida.avisos));
});

// ---------------------------------------------------------------- trecho longe do começo

describe('T59 trecho longe do começo', () => {
  // Clarão e bipe aos 71 s e aos 73 s; um bipe aos 68 s, fora do trecho, denuncia som lido do lugar errado.
  const imagem = ['-f', 'lavfi', '-i', 'color=c=black:s=64x36:r=30:d=90', '-vf',
    "drawbox=c=white:t=fill:enable='between(n,2130,2135)+between(n,2190,2195)'"];
  const tons = (atraso: number) => ['-f', 'lavfi', '-i',
    `aevalsrc='0.5*sin(2*PI*1000*t)*(between(t,${68 - atraso},${68.2 - atraso})+between(t,${71 - atraso},${71.2 - atraso})+between(t,${73 - atraso},${73.2 - atraso}))':s=48000:d=${90 - atraso}`];
  const casos: [string, string, string[]][] = [
    ['mp4', 'longe.mp4', [...imagem.slice(0, 4), ...tons(0), ...imagem.slice(4), ...H264]],
    ['.ts com o audio 2 s atrasado', 'longe.ts',
      [...imagem.slice(0, 4), '-itsoffset', '2', ...tons(2), ...imagem.slice(4), '-c:v', 'mpeg2video', '-q:v', '5', '-c:a', 'aac']],
  ];

  for (const [nome, arquivo, args] of casos) {
    test(`comp. 4 e 6: som e imagem continuam juntos num trecho longe do comeco, em ${nome}`, async () => {
      const original = midia(arquivo);
      ffmpeg([...args, original]);
      const gravacao = await gravar(original, [palavra('UM', 71, 71.4), palavra('DOIS', 73, 73.4)]);

      const saida = await cortarComSucesso(gravacao);

      const claroes = inicios(quadrosClaros(lerQuadros(saida.video)));
      const tonsOuvidos = iniciosDosTons(saida.video);
      assert.equal(claroes.length, 2, `clarões em ${claroes}`);
      assert.equal(tonsOuvidos.length, 2, `bipes em ${tonsOuvidos}`);
      assertPerto(claroes[0]!, 6, 2, 'primeiro clarão');
      claroes.forEach((quadro, i) => assertPerto(tonsOuvidos[i]!, quadro, 1.05, `bipe ${i + 1}`));
    });
  }
});
