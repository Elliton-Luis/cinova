// T48 comp. 2, 5, 6, 23, 24 e 27: o que se ouve no arquivo mixado com pausa.
import { comAudioUnico, type Cena } from './pausa_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const { amostras, nivel, tom, ffmpeg, lufsIntegrado } = await import('./ensaio_som_de_teste.ts');

const HZ = [300, 430, 560, 690];
type Trecho = { de: number; ate: number; hz: number };

/** Os trechos com som e a frequência de cada um, em janelas de 10 ms. */
function trechos(x: Float32Array): Trecho[] {
  const ativas = Array.from({ length: Math.floor(x.length / 480) }, (_, j) => {
    const janela = x.subarray(j * 480, (j + 1) * 480);
    return Math.sqrt(janela.reduce((s, v) => s + v * v, 0) / 480) > 0.02;
  });
  const saida: { de: number; ate: number }[] = [];
  ativas.forEach((ativa, j) => {
    if (!ativa) return;
    const ultimo = saida.at(-1);
    if (ultimo && j / 100 - ultimo.ate < 0.035) ultimo.ate = (j + 1) / 100;
    else saida.push({ de: j / 100, ate: (j + 1) / 100 });
  });
  return saida.map((t) => ({ ...t, hz: [...HZ].sort((a, b) => nivel(x, [b], t.de, t.ate) - nivel(x, [a], t.de, t.ate))[0] }));
}

function conferirTrechos(obtidos: Trecho[], esperados: [number, number, number][]): void {
  const lido = obtidos.map((t) => `${t.de}-${t.ate}@${t.hz}`).join(' ');
  assert.equal(obtidos.length, esperados.length, lido);
  esperados.forEach(([de, ate, hz], i) => {
    const t = obtidos[i];
    assert.ok(t.hz === hz && Math.abs(t.de - de) <= 0.06 && Math.abs(t.ate - ate) <= 0.06, `esperado ${de}-${ate}@${hz}: ${lido}`);
  });
}

const cenas = (pausa: string, fimDaPrimeira: number, comeco2: number): Cena[] => [
  { id: 'c0', params: pausa, ate: fimDaPrimeira, palavras: [['um', 0.5, 1], ['dois.', 1.2, 1.7]] },
  { id: 'c1', palavras: [['tres', comeco2, 2.8], ['quatro.', 3, 3.5]] },
];
const voz = async (pausa: string, fim = 2, comeco2 = 2.3) =>
  amostras(await (await comAudioUnico(cenas(pausa, fim, comeco2), 4, { hz: HZ })).mixar());

test('T48 comp. 6: sem pausa, as palavras tocam onde estao no audio original', async () => {
  const x = await voz('');

  assert.ok(Math.abs(x.length / 48000 - 4) < 0.02);
  conferirTrechos(trechos(x), [[0.5, 1, 300], [1.2, 1.7, 430], [2.3, 2.8, 560], [3, 3.5, 690]]);
});

for (const [nome, fim, comeco2] of [['silencio folgado', 2, 2.3], ['fim da cena na palavra seguinte', 2.3, 2.3], ['silencio de 80 ms', 1.78, 1.78]] as const) {
  test(`T48 comp. 2: com pausa e ${nome}, nenhuma palavra e cortada ou repetida e o resto anda 2 s`, async () => {
    const x = await voz('pausa=2', fim, comeco2);

    assert.ok(Math.abs(x.length / 48000 - 6) < 0.05, `${x.length / 48000} s`);
    conferirTrechos(trechos(x), [[0.5, 1, 300], [1.2, 1.7, 430], [comeco2 + 2, 4.8, 560], [5, 5.5, 690]]);
  });
}

// Fala de 0,5 a 4 s e de 4,6 a 8 s; com 3 s de pausa, a segunda começa em 7,6 s.
const CENAS_COM_MUSICA: Cena[] = [
  { id: 'c0', params: 'pausa=3', ate: 4.3, palavras: [['um.', 0.5, 4]] },
  { id: 'c1', palavras: [['dois.', 4.6, 8]] },
];
for (const [perfil, tipo, params] of [['ensaio_escuro', 'ensaio_frase', 'texto="Ideia"'], ['documentario_escuro', 'doc_abertura', 'titulo="Um"']]) {
  test(`T48 comp. 5 e 27: em ${perfil}, a musica na pausa fica de 7 a 9 LU abaixo da voz, sem degrau`, async () => {
    tom('fundo', 2000, 0.2, 30);
    const feito = await comAudioUnico(CENAS_COM_MUSICA, 9, {
      perfil, tipo, params, hz: [250], cabecalho: ['musica: arquivo="assets/musicas/fundo.wav"', 'som_do_filme: nao', 'filme_antigo: 0'],
    });
    const wav = await feito.mixar();
    const x = amostras(wav);
    const lufs = (de: number, ate: number) => {
      const pedaco = `${wav}.${de}.wav`;
      ffmpeg(['-ss', String(de), '-t', String(ate - de), '-i', wav, pedaco]);
      return lufsIntegrado(pedaco);
    };
    const musica = (de: number, ate: number) => nivel(x, [2000], de, ate);

    const abaixo = lufs(1, 3.5) - lufs(5.1, 6.5);
    assert.ok(abaixo >= 7 && abaixo <= 9, `a musica na pausa fica ${abaixo.toFixed(1)} LU abaixo da voz`);
    assert.ok(Math.abs(musica(8.4, 10) - musica(2, 3.5)) <= 2.5, `antes ${musica(2, 3.5)}, depois ${musica(8.4, 10)}`);
    for (let t = 3.5; t < 8.5; t += 0.05) {
      const degrau = Math.abs(musica(t + 0.05, t + 0.1) - musica(t, t + 0.05));
      assert.ok(degrau < 5, `degrau de ${degrau.toFixed(1)} dB em ${t.toFixed(2)} s`);
    }
  });
}

// A cena muda no meio tem uma janela que entra na fala seguinte: o corte vale entre as palavras reais.
const COM_CENA_MUDA = (pausa: string, ateDaPrimeira: number, ateDaMuda: number): Cena[] => [
  { id: 'c0', ate: ateDaPrimeira, palavras: [['um.', 0.5, 5]] },
  { id: 'muda', params: pausa, ate: ateDaMuda },
  { id: 'c2', palavras: [['dois', 5.6, 6.5], ['tres.', 6.8, 7.5]] },
];

for (const [nome, ate0, ate1] of [['janela que invade a fala seguinte', 5, 6.2], ['janela que comeca dentro da fala anterior', 4.5, 5.2]] as const) {
  test(`T48 comp. 23: cena muda com pausa e ${nome}: o corte fica entre 5,0 e 5,6 s`, async () => {
    const fazer = (pausa: string) => comAudioUnico(COM_CENA_MUDA(pausa, ate0, ate1), 8, { hz: HZ });
    const [sem, com] = [await fazer(''), await fazer('pausa=2')];
    const x = amostras(await com.mixar());

    conferirTrechos(trechos(x), [[0.5, 5, 300], [7.6, 8.5, 430], [8.8, 9.5, 560]]);
    assert.ok(Math.abs(x.length / 48000 - 10) < 0.05, `${x.length / 48000} s`);
    assert.equal(com.timeline.cenas[1].duracao, sem.timeline.cenas[1].duracao + 48);
    assert.equal(com.timeline.duracao, sem.timeline.duracao + 48);
  });
}

// Alinhamento estimado: os tempos erram o áudio por até 0,2 s, para os dois lados.
for (const [nome, fimEstimado, comecoEstimado] of [['atrasado', 2.45, 2.5], ['adiantado', 1.55, 1.6]] as const) {
  test(`T48 comp. 24: no metodo proporcional ${nome}, a pausa entra no silencio e nenhum tom e cortado`, async () => {
    const feito = await comAudioUnico(cenas('pausa=2', fimEstimado, 2.3), 4, {
      hz: HZ, metodo: 'proporcional', estimadas: [[[0.5, 1], [1.2, fimEstimado]], [[comecoEstimado, 2.8], [3, 3.5]]],
    });

    conferirTrechos(trechos(amostras(await feito.mixar())), [[0.5, 1, 300], [1.2, 1.7, 430], [4.3, 4.8, 560], [5, 5.5, 690]]);
  });
}

/** Tudo o que o comando escreve na saída enquanto o trabalho roda. */
async function saidaDe<T>(trabalho: () => Promise<T>): Promise<{ feito: T; saida: string }> {
  const linhas: string[] = [];
  const originais = { log: console.log, warn: console.warn, error: console.error, stderr: process.stderr.write };
  console.log = console.warn = console.error = (...partes: unknown[]) => { linhas.push(partes.join(' ')); };
  process.stderr.write = ((parte: unknown) => { linhas.push(String(parte)); return true; }) as typeof process.stderr.write;
  try {
    return { feito: await trabalho(), saida: linhas.join('\n') };
  } finally {
    Object.assign(console, { log: originais.log, warn: originais.warn, error: originais.error });
    process.stderr.write = originais.stderr;
  }
}

test('T48 comp. 24: no proporcional sem silencio, a pausa nao entra e a saida avisa a cena', async () => {
  const coladas: Cena[] = [
    { id: 'cena_colada', params: 'pausa=2', ate: 2, palavras: [['um.', 0.5, 2]] },
    { id: 'c1', palavras: [['dois.', 2, 3.5]] },
  ];
  const { feito, saida } = await saidaDe(async () => {
    const projeto = await comAudioUnico(coladas, 4, { hz: HZ, metodo: 'proporcional' });
    return { ...projeto, wav: await projeto.mixar() };
  });
  const x = amostras(feito.wav);
  const escrito = `${saida}\n${JSON.stringify(feito.timeline)}`;

  assert.ok(Math.abs(x.length / 48000 - 4) < 0.02, `${x.length / 48000} s`);
  assert.equal(feito.timeline.duracao, 96);
  assert.deepEqual(trechos(x).map((t) => [Math.round(t.de * 10) / 10, Math.round(t.ate * 10) / 10]), [[0.5, 3.5]]);
  assert.match(escrito, /pausa[^\n]*cena_colada|cena_colada[^\n]*pausa [^\n]/i);
});
