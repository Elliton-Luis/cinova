// T45 correção 5: sem o texto, o lugar do título e do apoio é fundo liso em todos os momentos.
import { prepararAuditoria, tela } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizar } from './anuncio_de_teste.ts';
import { manchado, pontos } from './contraste_de_teste.ts';
import type { Proporcao } from './modelo_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

const TITULO = 'Levantar a estrutura';
const APOIO = 'Parede, laje e telhado.';
const MOMENTOS = [0.3, 0.5, 0.7, 0.95];

export function conferirMaquinasForaDoTexto(proporcao: Proporcao): void {
  prepararAuditoria();

  for (const obra of ['casa', 'predio', 'rua']) {
    test(`T45 correcao 5: em ${obra} ${proporcao}, nenhuma maquina passa sobre o texto`, async (t) => {
      const cenas = [
        ...[1, 2, 3, 4].map((n) => `obra_etapa | 6s | numero=${n} titulo="${TITULO}" texto="${APOIO}" obra=${obra}`),
        `obra_antes | 6s | titulo="${TITULO}" obra=${obra}`,
        `obra_comparacao | 6s | titulo="${TITULO}" obra=${obra}`,
      ];
      for (const cena of cenas) {
        await t.test(cena.split(' titulo')[0], async () => {
          const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, proporcao));
          const assentada = await tela(tl, Math.floor(tl.duracao * 0.8));
          const junto = normalizar(`${TITULO}|${APOIO}`);
          const caixas = assentada.textos
            .filter((x) => x.texto.length > 2 && junto.includes(normalizar(x.texto)))
            .flatMap((x) => x.caixas.map((c) => ({ ...c, y: c.y + x.letra * 0.2, a: c.a - x.letra * 0.4 })));
          assert.ok(caixas.length > 0, 'titulo fora da tela');

          for (const momento of MOMENTOS) {
            const sem = await tela(tl, Math.floor(tl.duracao * momento), true);
            const sujeira = manchado(caixas.flatMap((c) => pontos(sem, c)));
            assert.ok(sujeira < 0.02, `a ${momento * 100}% da cena: ${(sujeira * 100).toFixed(1)}% do texto coberto`);
          }
        });
      }
    });
  }
}
