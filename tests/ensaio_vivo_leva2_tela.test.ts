// T50: começo, meio e fim de cada efeito, em 16:9 e 9:16, o meio igual em 2 desenhos, o escuro da tinta e os cantos da água.
import { conferirMesmoQuadro, linha, PARADA, prepararVivo, tela, type Tela } from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comEfeitoDaLeva2, LEVA2 } from './efeitos_leva2_de_teste.ts';
import { distancia, limpa, momentos } from './efeitos_tela_de_teste.ts';
import { falaCom } from './quadro_de_teste.ts';

prepararVivo();

/** Fração dos pontos escuros. */
function escuros({ rgb }: Tela): number {
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) if (Math.max(rgb[i], rgb[i + 1], rgb[i + 2]) <= 40) n++;
  return n / (rgb.length / 3);
}

const luz = ({ rgb }: Tela): number => rgb.reduce((a, v) => a + v, 0) / rgb.length;
const mudancaMedia = (a: Tela, b: Tela): number => a.rgb.reduce((n, v, i) => n + Math.abs(v - b.rgb[i]), 0) / a.rgb.length;

/** Fração dos pontos com salto forte de luz para o vizinho: mede os traços. */
function tracos({ rgb, largura, altura }: Tela): number {
  const claro = (x: number, y: number) => rgb[(y * largura + x) * 3] + rgb[(y * largura + x) * 3 + 1] + rgb[(y * largura + x) * 3 + 2];
  let n = 0;
  for (let y = 0; y < altura - 1; y++) {
    for (let x = 0; x < largura - 1; x++) if (Math.max(Math.abs(claro(x, y) - claro(x + 1, y)), Math.abs(claro(x, y) - claro(x, y + 1))) > 60) n++;
  }
  return n / (largura * altura);
}

/** Pontos dourados; a obra de teste não tem nenhum. */
function dourados({ rgb }: Tela): number {
  let n = 0;
  for (let i = 0; i < rgb.length; i += 3) if (rgb[i] > 150 && rgb[i + 1] > 100 && rgb[i + 1] < rgb[i] * 0.95 && rgb[i + 2] < rgb[i] * 0.65) n++;
  return n / (rgb.length / 3);
}

for (const nome of Object.keys(LEVA2)) {
  for (const formato of ['16:9', '9:16']) {
    test(`T50: comeco, meio e fim de ${nome} em ${formato}`, async () => {
      const troca = LEVA2[nome].length > 0;
      const obra = await limpa('obra.png', formato);
      const fundo = troca ? await limpa('mundo.png', formato) : undefined;
      const params = comEfeitoDaLeva2(nome).replace('fundo.png', 'mundo.png');
      const { tl, meio, comeco, doMeio, fim } = await momentos(nome, params, formato);

      // O restauro começa com o verniz velho sobre a obra (comp. 7).
      if (nome === 'restauro') assert.ok(mudancaMedia(comeco, obra) > 10, `o começo não tem verniz: ${mudancaMedia(comeco, obra)}`);
      else assert.ok(distancia(comeco, obra) < 0.03, `o começo não parece a obra: ${distancia(comeco, obra)}`);
      assert.ok(mudancaMedia(doMeio, obra) > 5, `o meio é a obra parada: ${mudancaMedia(doMeio, obra)}`);
      if (fundo) {
        assert.ok(distancia(doMeio, fundo) > 0.04, `o meio já é o fundo: ${distancia(doMeio, fundo)}`);
        assert.ok(distancia(fim, fundo) < 0.05, `o fim não é o fundo: ${distancia(fim, fundo)}`);
      }
      if (nome === 'restauro') assert.ok(distancia(fim, obra) < 0.05, `o fim não é a obra limpa: ${distancia(fim, obra)}`);
      if (nome === 'ouro') {
        assert.ok(dourados(fim) > 0.005, `sem ouro no fim: ${dourados(fim)}`);
        assert.ok(distancia(fim, obra) < 0.5, `o ouro cobriu a obra: ${distancia(fim, obra)}`);
      }
      if (nome === 'gravura') assert.ok(tracos(fim) > 2 * tracos(obra) + 0.02, `sem linhas: ${tracos(fim)} e ${tracos(obra)}`);
      if (nome === 'constelacao') {
        assert.ok(luz(fim) < 0.75 * luz(obra), `a obra não escureceu: ${luz(fim)} e ${luz(obra)}`);
        assert.ok(tracos(fim) > tracos(obra) + 0.005, `sem linhas: ${tracos(fim)} e ${tracos(obra)}`);
      }
      await conferirMesmoQuadro(tl, meio);
    });
  }
}

// 4 quadros de passo: um instante escuro de 4 quadros já aparece.
const [EFEITO_DE, EFEITO_ATE, PASSO] = [48, 180, 4];

test('T50 item 2: a tinta tem um instante escuro, com mais de 90% da tela, e ele dura no maximo 0,4 s', async () => {
  const tl = linha(`== c1 vivo_quadro | 8s | ${comEfeitoDaLeva2('tinta', PARADA)} quando_efeito="agora"`, '16:9',
    falaCom(['agora', EFEITO_DE]));
  const escura = async (frame: number) => escuros(await tela(tl, frame)) > 0.9;
  const vistas: number[] = [];
  for (let frame = EFEITO_DE; frame <= EFEITO_ATE; frame += PASSO) if (await escura(frame)) vistas.push(frame);
  assert.ok(vistas.length > 0, 'a tela nunca passa de 90% escura');
  /** O último quadro escuro entre um escuro e um claro. */
  const borda = async (dentro: number, fora: number) => {
    while (Math.abs(fora - dentro) > 1) {
      const meio = Math.round((dentro + fora) / 2);
      if (await escura(meio)) dentro = meio;
      else fora = meio;
    }
    return dentro;
  };
  const de = await borda(vistas[0], vistas[0] - PASSO);
  const ate = await borda(vistas.at(-1)!, vistas.at(-1)! + PASSO);

  assert.ok(ate - de + 1 <= 0.4 * tl.formato.fps, `${(ate - de + 1) / tl.formato.fps} s com a tela escura`);
});

test('T50 item 3: na agua em 9:16, com obra alta e a cena minima, os 4 cantos do ultimo quadro sao do fundo limpo', async () => {
  const agua = 'efeito=agua fundo_limpo="fundo_alto.png"';
  // 4 s: a duração mínima da água no registro.
  const tl = linha(`== c1 vivo_quadro | 4s | imagem="obra_alta.png" ${agua} ${PARADA}`, '9:16');
  const [quadro, fundo] = [await tela(tl, tl.duracao - 1), await limpa('fundo_alto.png', '9:16')];
  const { largura, altura } = quadro;

  for (const [x, y] of [[0, 0], [largura - 4, 0], [0, altura - 4], [largura - 4, altura - 4]]) {
    const canto = (t: Tela) => [0, 1, 2].map((c) => {
      let soma = 0;
      for (let j = y; j < y + 4; j++) for (let i = x; i < x + 4; i++) soma += t.rgb[(j * largura + i) * 3 + c];
      return Math.round(soma / 16);
    });
    canto(quadro).forEach((v, c) => assert.ok(Math.abs(v - canto(fundo)[c]) <= 25, `canto ${x},${y}: ${canto(quadro)} e ${canto(fundo)}`));
  }
});
