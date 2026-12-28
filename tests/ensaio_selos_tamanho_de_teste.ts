// Comp. 16: o tamanho do texto pela "tinta" dele. A área das letras cresce com o quadrado do tamanho,
// e a medida não muda quando o texto muda de lugar ou quebra em mais linhas.
import { fala, gravarCor, logo, noAcervo, type CenaDeSelo } from './ensaio_selos_de_teste.ts';
import { desenhar, gravarPrint, prepararQuadrosComSelos, type Caixa, type Ponto } from './ensaio_selos_quadro_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';

const PARADO = 200;
/** Folga da medida (antialias em escala 0,25), para baixo do mínimo do contrato. */
const ERRO_DA_MEDIDA = 0.03;

const TIPOS: [string, string][] = [
  ['ensaio_frase', 'texto="Quem duvida aprende a pensar"'],
  ['ensaio_imagem_texto', 'titulo="Quem duvida aprende" texto="Perguntar de novo muda tudo" imagem="originais/selos/escura.png"'],
  ['ensaio_definicao', 'termo="Duvida" significado="Perguntar de novo"'],
  ['ensaio_comparacao', 'esq_titulo="Opinião" esq_texto="o que me parece" dir_titulo="Saber" dir_texto="o que posso mostrar"'],
  ['ensaio_mapa', 'centro="Saber algo" ramos="Crença: aceitar, repetir; Razão: perguntar, conferir"'],
  ['ensaio_linha_tempo', 'titulo="Uma pergunta antiga" eventos="1641|Descartes duvida de tudo;1748|Hume desconfia do hábito"'],
  ['ensaio_encerramento', 'titulo="Pense bem"'],
];

type Quadro = Awaited<ReturnType<typeof desenhar>>;
const luz = (q: Quadro, i: number): number => 0.299 * q.rgb[i * 3] + 0.587 * q.rgb[i * 3 + 1] + 0.114 * q.rgb[i * 3 + 2];

/** A caixa do selo inteiro: do miolo colorido até onde o papel claro vai. */
export function caixaDoSelo(q: Quadro, miolo: Ponto[]): Caixa {
  assert.ok(miolo.length > 0, 'o selo nao aparece no quadro');
  const visto = new Set(miolo.map((p) => p.y * q.largura + p.x));
  const fila = [...visto];
  const caixa = { x0: q.largura, x1: 0, y0: q.altura, y1: 0 };
  while (fila.length) {
    const i = fila.pop()!;
    const [x, y] = [i % q.largura, Math.floor(i / q.largura)];
    caixa.x0 = Math.min(caixa.x0, x);
    caixa.x1 = Math.max(caixa.x1, x);
    caixa.y0 = Math.min(caixa.y0, y);
    caixa.y1 = Math.max(caixa.y1, y);
    for (const [dx, dy] of [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]) {
      const j = (y + dy) * q.largura + x + dx;
      if (x + dx < 0 || x + dx >= q.largura || y + dy < 0 || y + dy >= q.altura || visto.has(j) || luz(q, j) <= 100) continue;
      visto.add(j);
      fila.push(j);
    }
  }
  return caixa;
}

export function tinta(q: Quadro, selos: Caixa[]): number {
  let soma = 0;
  for (let i = 0; i < q.largura * q.altura; i++) {
    const [x, y] = [i % q.largura, Math.floor(i / q.largura)];
    const noSelo = selos.some((c) => x >= c.x0 - 6 && x <= c.x1 + 6 && y >= c.y0 - 6 && y <= c.y1 + 6);
    if (!noSelo && luz(q, i) > 60) soma += luz(q, i) - 20;
  }
  return soma;
}

export function testarTamanhoDoTexto(formato: '16:9' | '9:16'): void {
  gravarCor(noAcervo('originais', 'selos', 'escura.png'), '0x202020', '600x800');
  const imagem = gravarPrint('tamanho', 800, 500);
  const falas = fala('veja agora');
  const PRINT = `imagem="${imagem}" quando="veja"`;
  const cena = (tipo: string, params: string, selos: string[]): CenaDeSelo => ({ tipo, params, selos, falas });
  const CASOS: { nome: string; selos: string[]; minimo: number; larguras: ['magenta' | 'ciano', number][] }[] = [
    { nome: 'logo', selos: [logo('netflix', 'veja')], minimo: 0.85, larguras: [['ciano', 0]] },
    { nome: 'print', selos: [PRINT], minimo: 0.75, larguras: [['magenta', 300]] },
    { nome: 'dois selos', selos: [PRINT, logo('netflix', 'veja')], minimo: 0.75, larguras: [['magenta', 300], ['ciano', 150]] },
  ];
  prepararQuadrosComSelos([cena('ensaio_imagem_texto', TIPOS[1][1], [PRINT, logo('netflix', 'veja')])]);

  test(`T26 comp. 16: em ${formato}, o texto da cena com selo continua legivel`, async (t) => {
    for (const [tipo, params] of TIPOS) {
      const sem = tinta(await desenhar(cena(tipo, params, []), PARADO, formato), []);
      for (const caso of CASOS) {
        await t.test(`${tipo} com ${caso.nome}`, async () => {
          const q = await desenhar(cena(tipo, params, caso.selos), PARADO, formato);
          const selos = caso.larguras.map(([cor, minima]) => ({ minima, caixa: caixaDoSelo(q, q.pontos(cor)) }));

          const escala = Math.sqrt(tinta(q, selos.map((s) => s.caixa)) / sem);

          assert.ok(sem > 0, 'a cena sem selo nao tem texto');
          assert.ok(escala >= caso.minimo - ERRO_DA_MEDIDA,
            `texto com ${Math.round(escala * 100)}% do tamanho; minimo ${caso.minimo * 100}%`);
          // O selo encolhe para o texto caber, mas não abaixo do piso: carta 150 px, print 300 px.
          for (const { minima, caixa } of selos) {
            const largura = (caixa.x1 - caixa.x0 + 1) * 4;
            assert.ok(largura >= minima - 8, `selo com ${largura} px de largura; piso ${minima} px`);
          }
        });
      }
    }
  });
}
