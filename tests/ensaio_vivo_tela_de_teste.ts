// T48 comp. 9 e 15: os textos das 3 cenas no limite de tamanho, num formato.
import { linha, normal, pedacosDe, prepararVivo, tela } from './ensaio_vivo_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { conferirDentro, conferirSemSobreposicao } from './anuncio_tela_de_teste.ts';
import { conferirContrasteDosTextos } from './contraste_de_teste.ts';

const TITULO = 'Ninguém escolhe sem adorar alguma coisa.';
const SIGNIFICADO = 'Dar a uma coisa criada o lugar, a confiança e o medo que só o que é maior merece de nós. ';
const significado = SIGNIFICADO.trim();
// A legenda mais alta (2 linhas) começa abaixo destes limites.
const FORMATOS = { '16:9': { largura: 1920, altura: 1080, legenda: 900 }, '9:16': { largura: 1080, altura: 1920, legenda: 1440 } };
const CENAS: [string, string, string[]][] = [
  ['vivo_quadro', `imagem="branco.png" titulo="${TITULO}" destaque="adorar"`, [TITULO]],
  ['vivo_quadro', `imagem="branco.png" lado=esquerda titulo="${TITULO}"`, [TITULO]],
  ['vivo_definicao', `imagem="branco.png" termo="Idolatria" significado="${significado}"`, ['Idolatria', significado]],
  ['vivo_troca', `imagem="branco.png" recorte="figura.png" titulo="${TITULO}"`, [TITULO]],
];

export function conferirVivo(formato: keyof typeof FORMATOS): void {
  const { largura, altura, legenda } = FORMATOS[formato];
  prepararVivo();

  test('T48 comp. 9: os textos de teste estao no limite do contrato', () => {
    assert.ok(TITULO.length === 40 && significado.length >= 85 && significado.length <= 90, `${TITULO.length} ${significado.length}`);
  });

  for (const [tipo, params, escritos] of CENAS) {
    const nome = `${tipo}${params.includes('lado=esquerda') ? ' lado=esquerda' : ''}`;
    test(`T48 comp. 9 e 15: ${nome} em ${formato} cabe, nao encosta na legenda e tem contraste`, async () => {
      const tl = linha(`== c1 ${tipo} | 7s | ${params}`, formato);
      const com = await tela(tl, 120);
      const proprios = escritos.flatMap((e) => pedacosDe(com.textos, e));
      for (const escrito of escritos) {
        assert.ok(normal(pedacosDe(com.textos, escrito).map((t) => t.texto).join('')).includes(normal(escrito)), `falta "${escrito}"`);
      }
      conferirDentro(proprios, largura, altura, 0, legenda);
      conferirSemSobreposicao(proprios);
      conferirContrasteDosTextos(proprios, await tela(tl, 120, true));
      if (!params.includes('lado=esquerda')) return;
      for (const c of proprios.flatMap((t) => t.caixas)) {
        if (formato === '16:9') assert.ok(c.x + c.l / 2 < largura / 2, `texto fora da esquerda: ${c.x}`);
        else assert.ok(c.y + c.a / 2 < altura / 2, `texto fora do topo: ${c.y}`);
      }
    });
  }

  test(`T48 comp. 9: em ${formato}, o titulo some antes da troca e nada aparece sobre a cena seguinte`, async () => {
    const tl = linha(`== c1 vivo_quadro | 4s | imagem="obra.png" titulo="${TITULO}"\n== c2 vivo_quadro | 4s | imagem="mundo.png"`, formato);
    const inicio = tl.cenas[1].inicio;
    for (const frame of [inicio - 1, inicio, inicio + 6, inicio + 12, inicio + 24]) {
      assert.deepEqual(pedacosDe((await tela(tl, frame)).textos, TITULO).map((t) => `${frame}: ${t.texto} ${t.opacidade}`), []);
    }
  });
}
