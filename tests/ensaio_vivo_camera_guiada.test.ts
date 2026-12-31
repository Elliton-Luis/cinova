// T51: a câmera anda em linha reta, em velocidade e razão de zoom constantes. Sem navegador.
import './ambiente_isolado.ts';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { carregarPerfil } from '../engine/perfis_loader.ts';
import { interpretarRoteiro } from '../engine/roteiro/parser.ts';
import { validarRoteiroContraPerfil } from '../engine/roteiro/validar.ts';
import { enquadrarCamera, lerPontoNoTempo, limitarPonto } from '../perfis/ensaio_vivo/cenas/camera.ts';
import type { PontoDeCamera } from '../perfis/ensaio_vivo/parametros.ts';
import { REPOSITORIO } from './anuncio_de_teste.ts';

const [LARGURA_OBRA, ALTURA_OBRA, FPS, QUADROS] = [1920, 1080, 30, 240];
const TELAS = { '16:9': { largura: 1920, altura: 1080 }, '9:16': { largura: 1080, altura: 1920 } };
type Formato = keyof typeof TELAS;
const pontos = (texto: string): PontoDeCamera[] => texto.split(';').map((p) => {
  const [x, y, zoom] = p.split(',').map(Number);
  return { x, y, zoom };
});

// A mesma conta do Palco: os pontos entram na obra antes do caminho (comp. 3).
/** A janela visível, em pontos da obra: centro, largura, altura e escala, num quadro da cena. */
function janela(camera: PontoDeCamera[], quadro: number, formato: Formato) {
  const tela = TELAS[formato];
  const dentro = camera.map((p) => limitarPonto(p, ALTURA_OBRA, tela));
  const ponto = lerPontoNoTempo(dentro, quadro / (QUADROS - 1), QUADROS / FPS);
  const { escala, esquerda, topo } = enquadrarCamera(ponto, ALTURA_OBRA, tela);
  const [largura, altura] = [tela.largura / escala, tela.altura / escala];
  return { x: (tela.largura / 2 - esquerda) / escala, y: (tela.altura / 2 - topo) / escala, largura, altura, escala };
}
const janelas = (texto: string, formato: Formato) => Array.from({ length: QUADROS }, (_, q) => janela(pontos(texto), q, formato));

type Ponto = { x: number; y: number };
const distancia = (a: Ponto, b: Ponto): number => Math.hypot(a.x - b.x, a.y - b.y);
const passos = (lista: Ponto[]): number[] => lista.slice(1).map((p, i) => distancia(lista[i], p));
/** A maior distância dos pontos à reta que liga o primeiro ao último. */
function desvio(lista: Ponto[]): number {
  const [a, b] = [lista[0], lista.at(-1)!];
  return Math.max(...lista.map((p) => Math.abs((b.x - a.x) * (a.y - p.y) - (a.x - p.x) * (b.y - a.y)) / distancia(a, b)));
}
const constante = (valores: number[], folga: number, nome: string): void =>
  assert.ok(Math.max(...valores) - Math.min(...valores) <= folga * Math.max(...valores), `${nome} varia de ${Math.min(...valores)} a ${Math.max(...valores)}`);

/** Os pontos do 3º caso ficam dentro da obra; os outros pedem além da borda (comp. 3). */
const PARES: [string, string][] = [
  ['so anda', '0.3,0.4,2;0.7,0.6,2'],
  ['anda e aproxima', '0.45,0.5,1.3;0.6,0.45,2.4'],
  ['anda e afasta', '0.6,0.45,2.4;0.45,0.5,1.3'],
  ['pontos fora da borda', '0.02,0.5,1.3;0.98,0.05,2.2'],
  ['cantos sem folga', '0,0,1;1,1,1.8'],
];

for (const [nome, camera] of PARES) {
  for (const formato of Object.keys(TELAS) as Formato[]) {
    test(`T51 comp. 1 a 3 e 5: ${nome} em ${formato}, reta e constante ate o ultimo quadro`, () => {
      const todas = janelas(camera, formato);
      const [a, b] = [todas[0], todas.at(-1)!];
      const andou = distancia(a, b);

      if (andou > 1) {
        assert.ok(desvio(todas) < 0.5, `o centro sai ${desvio(todas)} pontos da reta`);
        // O ponto do alvo não desvia para os lados na tela.
        const alvo = todas.map((j) => ({ x: (b.x - j.x) * j.escala, y: (b.y - j.y) * j.escala }));
        if (distancia(alvo[0], alvo.at(-1)!) > 1) assert.ok(desvio(alvo) < 0.5, `o alvo sai ${desvio(alvo)} pontos da reta na tela`);
      }
      constante(todas.slice(1).map((j, i) => j.escala / todas[i].escala), 0.0005, 'a razão do zoom');
      if (Math.abs(b.largura - a.largura) > 1) {
        // Posição e tamanho andam juntos.
        for (const [q, j] of todas.entries()) {
          const [posicao, tamanho] = [distancia(a, j) / (andou || 1), (j.largura - a.largura) / (b.largura - a.largura)];
          if (andou > 1) assert.ok(Math.abs(posicao - tamanho) < 0.01, `quadro ${q}: posição ${posicao} e tamanho ${tamanho}`);
        }
      } else constante(passos(todas), 0.01, 'a velocidade');
      assert.ok(distancia(todas.at(-2)!, b) + Math.abs(todas.at(-2)!.largura - b.largura) > 0.05, 'parou antes do fim');
      for (const [q, j] of todas.entries()) {
        assert.ok(j.x - j.largura / 2 > -0.5 && j.x + j.largura / 2 < LARGURA_OBRA + 0.5
          && j.y - j.altura / 2 > -0.5 && j.y + j.altura / 2 < ALTURA_OBRA + 0.5, `quadro ${q}: mostra a borda`);
      }
    });
  }
}

// Trechos de 192 e 378 pontos, com uma virada de 90 graus. Zoom 2: todos os pontos ficam dentro da obra.
const COM_VIRADA = '0.3,0.35,2;0.4,0.35,2;0.4,0.7,2';

test('T51 comp. 4: 3 pontos tem uma so velocidade, com passagem de ate 0,5 s', () => {
  const todas = janelas(COM_VIRADA, '16:9');
  const v = passos(todas);
  const comum = [...v].sort((a, b) => a - b)[Math.floor(v.length / 2)];
  const fora = v.flatMap((passo, i) => (Math.abs(passo - comum) > 0.02 * comum ? [i] : []));

  assert.ok(comum > 0);
  if (fora.length) assert.ok(fora.at(-1)! - fora[0] + 1 <= 0.5 * FPS + 1, `velocidade desigual do quadro ${fora[0]} ao ${fora.at(-1)}`);
});

test('T51 comp. 4: a passagem nao passa do ponto, comeca no primeiro e acaba no ultimo', () => {
  const todas = janelas(COM_VIRADA, '16:9');
  const em = (x: number, y: number) => ({ x: x * LARGURA_OBRA, y: y * ALTURA_OBRA });

  assert.ok(distancia(todas[0], em(0.3, 0.35)) < 0.5 && distancia(todas.at(-1)!, em(0.4, 0.7)) < 0.5);
  for (const [i, j] of todas.slice(1).entries()) {
    assert.ok(j.x >= todas[i].x - 0.01 && j.y >= todas[i].y - 0.01, `quadro ${i + 1}: a câmera volta`);
    assert.ok(j.x <= 0.4 * LARGURA_OBRA + 0.5 && j.y <= 0.7 * ALTURA_OBRA + 0.5, `quadro ${i + 1}: passa do ponto`);
  }
  assert.ok(Math.min(...todas.map((j) => distancia(j, em(0.4, 0.35)))) < 0.25 * FPS * passos(todas)[10], 'a virada corta longe do ponto');
});

function avisosDeZoom(camera: string): string[] {
  const texto = `titulo: Zoom\nperfil: ensaio_vivo\nmusica: nenhuma\n== cena_do_zoom vivo_quadro | 6s | imagem="a.png" camera="${camera}"\nO guarda cruza o pátio enquanto a cidade dorme.\n`;
  const resultado = validarRoteiroContraPerfil(interpretarRoteiro(texto), carregarPerfil('ensaio_vivo'));
  assert.deepEqual(resultado.erros, [], 'o aviso nunca recusa');
  return resultado.avisos.filter((a) => a.includes('cena_do_zoom') && /zoom|aproxim|afast|(2|dois) pontos/i.test(a));
}

for (const [nome, camera] of [['sobe e desce', '0.5,0.5,1;0.5,0.5,1.5;0.5,0.5,1.2'], ['desce e sobe', '0.5,0.5,1.5;0.5,0.5,1.1;0.5,0.5,1.4']]) {
  test(`T51 comp. 10: zoom que ${nome} avisa com a cena e pede 2 pontos`, () => {
    const lista = avisosDeZoom(camera);

    assert.equal(lista.length, 1, lista.join(' | '));
    assert.match(lista[0], /(2|dois) pontos/i);
  });
}

for (const [nome, camera] of [
  ['so sobe', '0.5,0.5,1;0.5,0.5,1.2;0.5,0.5,1.4'],
  ['so desce', '0.5,0.5,1.4;0.5,0.5,1.2;0.5,0.5,1'],
  ['varia ate 5%', '0.5,0.5,1.2;0.5,0.5,1.4;0.5,0.5,1.35'],
]) {
  test(`T51 comp. 10: zoom que ${nome} nao avisa`, () => assert.deepEqual(avisosDeZoom(camera), []));
}

test('T51 comp. 11: os exemplos do REGRAS.md, do catalogo e o exemplo.txt nao aproximam e afastam', () => {
  for (const arquivo of ['REGRAS.md', 'catalogo.ts', 'exemplo.txt']) {
    const texto = readFileSync(path.join(REPOSITORIO, 'perfis', 'ensaio_vivo', arquivo), 'utf-8');
    for (const [, camera] of texto.matchAll(/camera(?:="|: ')(\d[\d.,;]*)/g)) {
      const zooms = pontos(camera).map((p) => p.zoom);
      const [sobe, desce] = [1.05, 1 / 1.05].map((limite) => zooms.slice(1).some((z, i) => (limite > 1 ? z / zooms[i] > limite : z / zooms[i] < limite)));
      assert.ok(!(sobe && desce), `${arquivo}: camera="${camera}"`);
    }
  }
});
