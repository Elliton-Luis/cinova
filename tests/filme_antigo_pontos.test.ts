// T33 comp. 3 e Prova: 90 s sobre uma imagem lisa. Conta os pontos, mede a luz e acha o risco.
import { ALTURA, LARGURA, linha, prepararFilme, rgb, trecho } from './filme_de_teste.ts';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { test } from 'node:test';

prepararFilme();

const LISA = ['== c1 ensaio_imagem | 90s | imagem="medio.png" modo="cheia" movimento="nenhum"'];
const [COMECO, FIM] = [26, 20];
const MARGEM = 8;
// O ponto tem até 12 px de raio na composição: 7 px na escala 0,25, com o desfoque.
const MAIOR_PONTO = 8;

type Medida = { brancos: number; pretos: number; luz: number; risco: boolean };

/** Junta os pontos mudados próximos; a distância vertical maior mantém o risco fino numa peça só. */
function manchas(mudados: Map<number, number>): { l: number; a: number; sinal: number }[] {
  const saida = [];
  for (const [inicio] of mudados) {
    if (!mudados.has(inicio)) continue;
    const fila = [inicio];
    let [x0, x1, y0, y1, sinal] = [LARGURA, 0, ALTURA, 0, 0];
    sinal += mudados.get(inicio)!;
    mudados.delete(inicio);
    while (fila.length) {
      const i = fila.pop()!;
      const [x, y] = [i % LARGURA, Math.floor(i / LARGURA)];
      [x0, x1, y0, y1] = [Math.min(x0, x), Math.max(x1, x), Math.min(y0, y), Math.max(y1, y)];
      for (let dy = -20; dy <= 20; dy++) {
        for (let dx = -6; dx <= 6; dx++) {
          const j = i + dy * LARGURA + dx;
          if (!mudados.has(j)) continue;
          sinal += mudados.get(j)!;
          mudados.delete(j);
          fila.push(j);
        }
      }
    }
    saida.push({ l: x1 - x0 + 1, a: y1 - y0 + 1, sinal });
  }
  return saida;
}

/** O verde de cada quadro, com um só FFmpeg por lote: um por quadro é lento demais. */
function verdes(pngs: Buffer[]): Buffer[] {
  const saida: Buffer[] = [];
  for (let i = 0; i < pngs.length; i += 200) {
    const r = spawnSync('ffmpeg', ['-v', 'error', '-f', 'image2pipe', '-c:v', 'png', '-i', '-', '-vf', 'format=gbrp,extractplanes=g',
      '-f', 'rawvideo', '-pix_fmt', 'gray', '-'], { input: Buffer.concat(pngs.slice(i, i + 200)), maxBuffer: 1 << 26 });
    assert.equal(r.status, 0, String(r.stderr));
    for (let j = 0; j < r.stdout.length; j += LARGURA * ALTURA) saida.push(r.stdout.subarray(j, j + LARGURA * ALTURA));
  }
  return saida;
}

function medir(quadro: Buffer, base: Buffer): Medida {
  const delta = new Float64Array(LARGURA * ALTURA);
  for (let i = 0; i < delta.length; i++) delta[i] = quadro[i] - base[i * 3 + 1];
  const luz = Float64Array.from(delta).sort()[delta.length >> 1];
  const mudados = new Map<number, number>();
  const colunas = new Float64Array(LARGURA);
  for (let y = MARGEM; y < ALTURA - MARGEM; y++) {
    for (let x = MARGEM; x < LARGURA - MARGEM; x++) {
      const d = delta[y * LARGURA + x] - luz;
      colunas[x] += d / (ALTURA - 2 * MARGEM);
      if (Math.abs(d) > 15) mudados.set(y * LARGURA + x, Math.sign(d));
    }
  }
  const pontos = manchas(mudados).filter((m) => m.l <= MAIOR_PONTO && m.a <= MAIOR_PONTO);
  return {
    brancos: pontos.filter((p) => p.sinal > 0).length, pretos: pontos.filter((p) => p.sinal < 0).length,
    luz, risco: colunas.some((c) => c > 4),
  };
}

/** Trechos seguidos em que o defeito está na tela: o tamanho e o maior número dele. */
function aparicoes(quantos: number[]): { quadros: number; maior: number }[] {
  const saida: { quadros: number; maior: number }[] = [];
  quantos.forEach((n, i) => {
    if (!n) return;
    if (!quantos[i - 1]) saida.push({ quadros: 0, maior: 0 });
    const atual = saida.at(-1)!;
    atual.quadros++;
    atual.maior = Math.max(atual.maior, n);
  });
  return saida;
}

test('T33 comp. 3: 1 branco por 10 s, ate 12 pontos em 60 s, luz ate 3 por cento e risco de ate 20 quadros', async (t) => {
  const com = linha(LISA);
  const base = await rgb(linha(LISA, ['filme_antigo: 0']), 700);
  const pngs: Buffer[] = [];
  await trecho(com, [COMECO, com.duracao - FIM - 1], (b, f) => { pngs[f - COMECO] = b; }, null);
  const medidas = verdes(pngs).map((q) => medir(q, base));
  assert.equal(medidas.length, 90 * 24 - COMECO - FIM);
  const [brancos, pretos] = [aparicoes(medidas.map((m) => m.brancos)), aparicoes(medidas.map((m) => m.pretos))];
  // Aparições por janela de 10 s do vídeo, e o número de pontos de cada uma, pelo quadro em que começa.
  const comecos = (quantos: number[]) => quantos.flatMap((n, i) => (n && !quantos[i - 1] ? [i + COMECO] : []));
  const [emBrancos, emPretos] = [comecos(medidas.map((m) => m.brancos)), comecos(medidas.map((m) => m.pretos))];
  const todos = [...emBrancos.map((q, i) => [q, brancos[i].maior]), ...emPretos.map((q, i) => [q, pretos[i].maior])];
  const janelas = Array.from({ length: 9 }, (_, j) => emBrancos.filter((q) => Math.floor(q / 240) === j).length);
  const resumo = `brancos ${JSON.stringify(brancos)}; pretos ${JSON.stringify(pretos)}`;
  t.diagnostic(resumo);

  await t.test('1 ponto branco por janela de 10 s', () => {
    // A primeira e a última janela perdem o começo e o fim: nelas, no máximo 1.
    assert.ok(janelas.slice(1, -1).every((n) => n === 1) && janelas[0] <= 1 && janelas[8] <= 1, `${janelas}`);
    assert.ok(brancos.every((a) => a.maior === 1), resumo);
  });
  await t.test('até 12 pontos em qualquer janela de 60 s, com pontos pretos', () => {
    assert.ok(pretos.length >= 1, resumo);
    for (const [de] of todos) {
      const n = todos.filter(([q]) => q >= de && q < de + 60 * 24).reduce((s, [, maior]) => s + maior, 0);
      assert.ok(n <= 12, `${n} pontos a partir do quadro ${de}: ${resumo}`);
    }
  });
  await t.test('cada ponto dura no máximo 2 quadros', () => {
    assert.ok([...brancos, ...pretos].every((a) => a.quadros <= 2), resumo);
  });
  await t.test('a luz oscila até 3%', () => {
    const luzes = medidas.map((m) => m.luz);
    const nivel = base[((ALTURA / 2) * LARGURA + LARGURA / 2) * 3 + 1];
    const [menor, maior] = [Math.min(...luzes), Math.max(...luzes)];
    // 3% do nível, mais o realce fixo de cerca de 2 tons e o arredondamento.
    assert.ok(maior > menor, 'a luz não oscila');
    assert.ok(Math.max(Math.abs(menor), Math.abs(maior)) <= nivel * 0.03 + 3, `luz de ${menor} a ${maior}, nível ${nivel}`);
  });
  await t.test('o risco vertical aparece e dura até 20 quadros', () => {
    const riscos = aparicoes(medidas.map((m) => Number(m.risco)));
    assert.ok(riscos.length >= 1, 'sem risco');
    assert.ok(riscos.every((r) => r.quadros <= 20), JSON.stringify(riscos));
  });
});
