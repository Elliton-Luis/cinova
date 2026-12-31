// T45 correção 6: marca, chamada, apoio e aviso com 24 px ou mais entre si.
import './ambiente_isolado.ts';
import { prepararAuditoria, tela, type Texto } from './auditoria_de_teste.ts';
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { normalizar } from './anuncio_de_teste.ts';
import { APOIO, TITULO } from './modelo_tela_de_teste.ts';
import { MODELO } from './obra_de_teste.ts';

prepararAuditoria();

const BLOCOS = ['Construtora Modelo', TITULO, APOIO, 'Empresa fictícia. Desenho ilustrativo.'];

/** A área das letras de um bloco, sem a sobra que a fonte reserva. */
function areaDe(textos: Texto[], bloco: string) {
  const caixas = textos
    .filter((t) => t.texto.length > 2 && normalizar(bloco).includes(normalizar(t.texto)))
    .flatMap((t) => t.caixas.map((c) => ({ x: c.x, l: c.l, topo: c.y + t.letra * 0.2, base: c.y + c.a - t.letra * 0.2 })));
  assert.ok(caixas.length > 0, `"${bloco}" fora da tela`);
  return {
    bloco,
    esquerda: Math.min(...caixas.map((c) => c.x)), direita: Math.max(...caixas.map((c) => c.x + c.l)),
    topo: Math.min(...caixas.map((c) => c.topo)), base: Math.max(...caixas.map((c) => c.base)),
  };
}

for (const obra of ['casa', 'predio', 'rua']) {
  test(`T45 correcao 6: no final de ${obra}, os 4 textos tem 24 px entre si nos dois formatos`, async () => {
    const [marca, chamada, apoio, aviso] = BLOCOS;
    const cena = `obra_final | 5s | marca="${marca}" chamada="${chamada}" apoio="${apoio}" aviso="${aviso}" obra=${obra}`;
    for (const formato of ['16:9', '9:16']) {
      const tl = MODELO.mudo(MODELO.roteiro(`== c1 ${cena}`, formato));
      const areas = (await tela(tl, tl.duracao - 1)).textos;
      const blocos = BLOCOS.map((b) => areaDe(areas, b));

      for (const [i, a] of blocos.entries()) {
        for (const b of blocos.slice(i + 1)) {
          const vao = Math.max(a.topo - b.base, b.topo - a.base, a.esquerda - b.direita, b.esquerda - a.direita);
          assert.ok(vao >= 24, `${formato}: "${a.bloco}" e "${b.bloco}" a ${Math.round(vao)} px`);
        }
      }
    }
  });
}
